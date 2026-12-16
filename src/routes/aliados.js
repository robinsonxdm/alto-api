// Red Alto: cafeterías aliadas y sus productos.
const express = require('express');
const { pool } = require('../config/db');
const { urlImagen, aNumero } = require('../utils');

const router = express.Router();

function aliadoJson(fila) {
    return {
        id: fila.id,
        nombre: fila.nombre,
        distrito: fila.distrito,
        direccion: fila.direccion,
        telefono: fila.telefono,          // puede ser null
        horario: fila.horario,
        motivo: fila.motivo,
        mapaUrl: fila.mapa_url
    };
}

function productoJson(req, fila) {
    return {
        id: fila.id,
        aliadoId: fila.aliado_id,
        nombre: fila.nombre,
        descripcion: fila.descripcion,
        precio: aNumero(fila.precio),
        stock: fila.stock,
        imagenUrl: urlImagen(req, fila.imagen)
    };
}

// Lista de aliados
router.get('/', async (req, res, next) => {
    try {
        const { rows } = await pool.query('SELECT * FROM aliados ORDER BY id');
        res.json(rows.map(aliadoJson));
    } catch (e) { next(e); }
});

// Un aliado con sus productos
router.get('/:id', async (req, res, next) => {
    try {
        const aliado = await pool.query('SELECT * FROM aliados WHERE id = $1', [req.params.id]);
        if (aliado.rows.length === 0) return res.status(404).json({ message: 'Aliado no encontrado' });
        const productos = await pool.query(
            'SELECT * FROM productos_aliado WHERE aliado_id = $1 ORDER BY id', [req.params.id]);
        res.json({
            ...aliadoJson(aliado.rows[0]),
            productos: productos.rows.map(f => productoJson(req, f))
        });
    } catch (e) { next(e); }
});

// Solo los productos de un aliado
router.get('/:id/productos', async (req, res, next) => {
    try {
        const { rows } = await pool.query(
            'SELECT * FROM productos_aliado WHERE aliado_id = $1 ORDER BY id', [req.params.id]);
        res.json(rows.map(f => productoJson(req, f)));
    } catch (e) { next(e); }
});

module.exports = router;
