// CRUD de platos de la carta de ALTO.
const express = require('express');
const { pool } = require('../config/db');
const { urlImagen, aNumero } = require('../utils');

const router = express.Router();

// Da forma al plato tal como lo recibe la app (camelCase, precio como número).
function aJson(req, fila) {
    return {
        id: fila.id,
        nombre: fila.nombre,
        descripcion: fila.descripcion,
        categoria: fila.categoria,
        precio: aNumero(fila.precio),
        stock: fila.stock,
        imagenUrl: urlImagen(req, fila.imagen),
        disponible: fila.disponible
    };
}

// Revisa los datos que envía la app al crear o editar un plato.
function validarPlato(body) {
    const { nombre, descripcion, precio, stock } = body;
    if (!nombre || !descripcion) return 'nombre y descripcion son obligatorios';
    if (typeof precio !== 'number' || precio < 0) return 'precio debe ser un número mayor o igual a 0';
    if (!Number.isInteger(stock) || stock < 0) return 'stock debe ser un entero mayor o igual a 0';
    return null;
}

// READ: listar la carta (opcional: ?categoria=Fondos)
router.get('/', async (req, res, next) => {
    try {
        const { categoria } = req.query;
        const { rows } = categoria
            ? await pool.query('SELECT * FROM platos WHERE categoria = $1 ORDER BY id', [categoria])
            : await pool.query('SELECT * FROM platos ORDER BY id');
        res.json(rows.map(f => aJson(req, f)));
    } catch (e) { next(e); }
});

// READ: un plato por id (pantalla de detalle)
router.get('/:id', async (req, res, next) => {
    try {
        const { rows } = await pool.query('SELECT * FROM platos WHERE id = $1', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Plato no encontrado' });
        res.json(aJson(req, rows[0]));
    } catch (e) { next(e); }
});

// CREATE: agregar un plato a la carta
router.post('/', async (req, res, next) => {
    try {
        const error = validarPlato(req.body);
        if (error) return res.status(400).json({ message: error });
        const { nombre, descripcion, categoria = 'Fondos', precio, stock, imagenUrl = null, disponible = true } = req.body;
        const { rows } = await pool.query(
            `INSERT INTO platos (nombre, descripcion, categoria, precio, stock, imagen, disponible)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [nombre, descripcion, categoria, precio, stock, imagenUrl, disponible]
        );
        res.status(201).json(aJson(req, rows[0]));
    } catch (e) { next(e); }
});

// UPDATE: editar un plato (precio, stock, descripción...)
router.put('/:id', async (req, res, next) => {
    try {
        const error = validarPlato(req.body);
        if (error) return res.status(400).json({ message: error });
        // Si no envían categoria, imagenUrl o disponible, se conserva el valor actual
        const { nombre, descripcion, categoria = null, precio, stock, imagenUrl = null, disponible = null } = req.body;
        const { rows } = await pool.query(
            `UPDATE platos SET nombre = $1, descripcion = $2, categoria = COALESCE($3, categoria), precio = $4,
                    stock = $5, imagen = COALESCE($6, imagen), disponible = COALESCE($7, disponible)
             WHERE id = $8 RETURNING *`,
            [nombre, descripcion, categoria, precio, stock, imagenUrl, disponible, req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Plato no encontrado' });
        res.json(aJson(req, rows[0]));
    } catch (e) { next(e); }
});

// DELETE: quitar un plato de la carta
router.delete('/:id', async (req, res, next) => {
    try {
        const { rowCount } = await pool.query('DELETE FROM platos WHERE id = $1', [req.params.id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Plato no encontrado' });
        res.json({ message: 'Plato eliminado' });
    } catch (e) { next(e); }
});

module.exports = router;
