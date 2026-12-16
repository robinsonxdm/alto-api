// Pedidos: carrito -> pedido -> compra.
// Un pedido puede mezclar platos de ALTO y productos de aliados (una sola cuenta).
const express = require('express');
const { pool } = require('../config/db');
const { aNumero, esEnteroPositivo } = require('../utils');

const router = express.Router();

const ESTADOS = ['PENDIENTE', 'EN_PREPARACION', 'ENTREGADO', 'CANCELADO'];

// Tabla de la base de datos según el tipo de ítem del carrito
const TABLA_POR_TIPO = { PLATO: 'platos', ALIADO: 'productos_aliado' };

function pedidoJson(pedido, detalle) {
    return {
        id: pedido.id,
        clienteNombre: pedido.cliente_nombre,
        clienteTelefono: pedido.cliente_telefono,
        mesa: pedido.mesa,
        total: aNumero(pedido.total),
        estado: pedido.estado,
        fecha: pedido.fecha,
        items: detalle.map(d => ({
            tipo: d.tipo,
            itemId: d.item_id,
            nombre: d.nombre,
            cantidad: d.cantidad,
            precioUnitario: aNumero(d.precio_unitario),
            subtotal: aNumero(d.subtotal)
        }))
    };
}

// Consulta del pedido con los datos del cliente (JOIN con clientes)
const SELECT_PEDIDO = `
    SELECT p.*, c.nombre AS cliente_nombre, c.telefono AS cliente_telefono
    FROM pedidos p JOIN clientes c ON c.id = p.cliente_id`;

// Deshace la transacción sin tumbar la API si la conexión ya se perdió
async function deshacer(cliente) {
    try { await cliente.query('ROLLBACK'); } catch (e) { /* conexión perdida */ }
}

async function buscarPedido(cliente, id) {
    const pedido = await cliente.query(`${SELECT_PEDIDO} WHERE p.id = $1`, [id]);
    if (pedido.rows.length === 0) return null;
    const detalle = await cliente.query(
        'SELECT * FROM pedido_detalle WHERE pedido_id = $1 ORDER BY id', [id]);
    return pedidoJson(pedido.rows[0], detalle.rows);
}

// Revisa el carrito y junta ítems repetidos (mismo tipo e id).
function validarCarrito(body) {
    const { clienteNombre, clienteTelefono, items } = body;
    if (!clienteNombre || !clienteTelefono) return { error: 'clienteNombre y clienteTelefono son obligatorios' };
    if (!Array.isArray(items) || items.length === 0) return { error: 'El carrito está vacío' };

    const agrupados = new Map();
    for (const item of items) {
        if (!TABLA_POR_TIPO[item.tipo]) return { error: 'tipo debe ser PLATO o ALIADO' };
        if (!esEnteroPositivo(item.itemId) || !esEnteroPositivo(item.cantidad)) {
            return { error: 'itemId y cantidad deben ser enteros mayores a 0' };
        }
        const clave = `${item.tipo}-${item.itemId}`;
        const previo = agrupados.get(clave);
        agrupados.set(clave, { tipo: item.tipo, itemId: item.itemId, cantidad: (previo ? previo.cantidad : 0) + item.cantidad });
    }
    return { items: [...agrupados.values()] };
}

// CREATE: confirmar la compra. Todo ocurre en una transacción:
// si un producto no tiene stock, no se guarda nada (ROLLBACK).
router.post('/', async (req, res, next) => {
    const { error, items } = validarCarrito(req.body);
    if (error) return res.status(400).json({ message: error });

    let cliente;
    try {
        cliente = await pool.connect();
        await cliente.query('BEGIN');
        let total = 0;
        const lineas = [];

        for (const item of items) {
            const tabla = TABLA_POR_TIPO[item.tipo];
            // FOR UPDATE bloquea la fila para que dos compras no vendan el mismo stock
            const { rows } = await cliente.query(
                `SELECT * FROM ${tabla} WHERE id = $1 FOR UPDATE`, [item.itemId]);
            if (rows.length === 0) {
                await deshacer(cliente);
                return res.status(404).json({ message: `No existe el producto ${item.tipo} con id ${item.itemId}` });
            }
            const producto = rows[0];
            if (producto.disponible === false) {
                await deshacer(cliente);
                return res.status(409).json({ message: `${producto.nombre} no está disponible hoy` });
            }
            if (producto.stock < item.cantidad) {
                await deshacer(cliente);
                return res.status(409).json({ message: `Stock insuficiente de ${producto.nombre} (quedan ${producto.stock})` });
            }
            // El precio sale de la base de datos, no de la app
            const precio = Number(producto.precio);
            const subtotal = precio * item.cantidad;
            total += subtotal;
            lineas.push({ ...item, nombre: producto.nombre, precio, subtotal });

            // Descuento de stock
            await cliente.query(`UPDATE ${tabla} SET stock = stock - $1 WHERE id = $2`, [item.cantidad, item.itemId]);
        }

        // Registra al cliente (o actualiza su nombre si ya compró antes con ese teléfono)
        const { clienteNombre, clienteTelefono, mesa = null } = req.body;
        const clienteBd = await cliente.query(
            `INSERT INTO clientes (nombre, telefono) VALUES ($1, $2)
             ON CONFLICT (telefono) DO UPDATE SET nombre = EXCLUDED.nombre
             RETURNING id`,
            [clienteNombre, clienteTelefono]
        );

        const pedido = await cliente.query(
            `INSERT INTO pedidos (cliente_id, mesa, total)
             VALUES ($1, $2, $3) RETURNING id`,
            [clienteBd.rows[0].id, mesa, total.toFixed(2)]
        );
        const pedidoId = pedido.rows[0].id;

        for (const l of lineas) {
            await cliente.query(
                `INSERT INTO pedido_detalle (pedido_id, tipo, item_id, nombre, cantidad, precio_unitario, subtotal)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [pedidoId, l.tipo, l.itemId, l.nombre, l.cantidad, l.precio, l.subtotal.toFixed(2)]
            );
        }

        await cliente.query('COMMIT');
        res.status(201).json(await buscarPedido(pool, pedidoId));
    } catch (e) {
        if (cliente) await deshacer(cliente);
        next(e);
    } finally {
        if (cliente) cliente.release();
    }
});

// READ: listar pedidos (opcional: ?telefono=999888777 para "Mis pedidos")
router.get('/', async (req, res, next) => {
    try {
        const { telefono } = req.query;
        const { rows } = telefono
            ? await pool.query(
                'SELECT p.id FROM pedidos p JOIN clientes c ON c.id = p.cliente_id WHERE c.telefono = $1 ORDER BY p.id DESC',
                [telefono])
            : await pool.query('SELECT id FROM pedidos ORDER BY id DESC');
        const pedidos = [];
        for (const fila of rows) pedidos.push(await buscarPedido(pool, fila.id));
        res.json(pedidos);
    } catch (e) { next(e); }
});

// READ: un pedido con su detalle
router.get('/:id', async (req, res, next) => {
    try {
        const pedido = await buscarPedido(pool, req.params.id);
        if (!pedido) return res.status(404).json({ message: 'Pedido no encontrado' });
        res.json(pedido);
    } catch (e) { next(e); }
});

// UPDATE: cambiar el estado del pedido
router.put('/:id/estado', async (req, res, next) => {
    try {
        const { estado } = req.body;
        if (!ESTADOS.includes(estado)) {
            return res.status(400).json({ message: `estado debe ser uno de: ${ESTADOS.join(', ')}` });
        }
        if (estado === 'CANCELADO') {
            return res.status(400).json({ message: 'Para cancelar usa DELETE /pedidos/:id (devuelve el stock)' });
        }
        const { rowCount } = await pool.query(
            "UPDATE pedidos SET estado = $1 WHERE id = $2 AND estado <> 'CANCELADO'", [estado, req.params.id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Pedido no encontrado o ya cancelado' });
        res.json(await buscarPedido(pool, req.params.id));
    } catch (e) { next(e); }
});

// DELETE: cancelar el pedido y devolver el stock
router.delete('/:id', async (req, res, next) => {
    let cliente;
    try {
        cliente = await pool.connect();
        await cliente.query('BEGIN');
        const { rows } = await cliente.query('SELECT estado FROM pedidos WHERE id = $1 FOR UPDATE', [req.params.id]);
        if (rows.length === 0) {
            await deshacer(cliente);
            return res.status(404).json({ message: 'Pedido no encontrado' });
        }
        if (rows[0].estado === 'CANCELADO') {
            await deshacer(cliente);
            return res.status(409).json({ message: 'El pedido ya estaba cancelado' });
        }
        const detalle = await cliente.query('SELECT * FROM pedido_detalle WHERE pedido_id = $1', [req.params.id]);
        for (const d of detalle.rows) {
            await cliente.query(`UPDATE ${TABLA_POR_TIPO[d.tipo]} SET stock = stock + $1 WHERE id = $2`, [d.cantidad, d.item_id]);
        }
        await cliente.query("UPDATE pedidos SET estado = 'CANCELADO' WHERE id = $1", [req.params.id]);
        await cliente.query('COMMIT');
        res.json({ message: 'Pedido cancelado y stock devuelto' });
    } catch (e) {
        if (cliente) await deshacer(cliente);
        next(e);
    } finally {
        if (cliente) cliente.release();
    }
});

module.exports = router;
