// Reservas de mesa: "Elige tu vista" (baranda, lounge o barra).
const express = require('express');
const { pool } = require('../config/db');
const { esEnteroPositivo } = require('../utils');

const router = express.Router();

// Mesas por zona según el plano de la pantalla Reserva
const MESAS_POR_ZONA = { BARANDA: 5, LOUNGE: 2, BARRA: 3 };

// Columnas con la fecha y la hora ya formateadas como texto
const COLUMNAS = "id, nombre, zona, mesa, to_char(fecha, 'YYYY-MM-DD') AS fecha, to_char(hora, 'HH24:MI') AS hora, personas, estado";

function reservaJson(fila) {
    return {
        id: fila.id,
        nombre: fila.nombre,
        zona: fila.zona,
        mesa: fila.mesa,
        fecha: fila.fecha,          // "2026-12-20"
        hora: fila.hora,             // "18:00"
        personas: fila.personas,
        estado: fila.estado
    };
}

// Fecha de hoy en Lima (AAAA-MM-DD), para no aceptar reservas en el pasado
function hoyEnLima() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

function validarReserva(body) {
    const { nombre, zona, mesa, fecha, hora, personas } = body;
    if (!nombre) return 'nombre es obligatorio';
    if (!MESAS_POR_ZONA[zona]) return 'zona debe ser BARANDA, LOUNGE o BARRA';
    if (!esEnteroPositivo(mesa) || mesa > MESAS_POR_ZONA[zona]) {
        return `mesa debe estar entre 1 y ${MESAS_POR_ZONA[zona]} para la zona ${zona}`;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '') || isNaN(Date.parse(fecha))) return 'fecha debe tener el formato AAAA-MM-DD';
    if (fecha < hoyEnLima()) return 'No se puede reservar en una fecha pasada';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora || '')) return 'hora debe tener el formato HH:MM';
    if (!esEnteroPositivo(personas)) return 'personas debe ser un entero mayor a 0';
    return null;
}

// Si dos personas reservan la misma mesa al mismo tiempo, la base de datos lo impide (índice único)
function mesaOcupadaOError(e, res, next) {
    if (e.code === '23505') return res.status(409).json({ message: 'Esa mesa ya está reservada a esa hora' });
    next(e);
}

// Mesas ocupadas para una fecha y hora (para pintar el plano)
// GET /reservas/ocupadas?fecha=2026-12-20&hora=18:00
router.get('/ocupadas', async (req, res, next) => {
    try {
        const { fecha, hora } = req.query;
        if (!fecha || !hora) return res.status(400).json({ message: 'fecha y hora son obligatorias' });
        const { rows } = await pool.query(
            "SELECT zona, mesa FROM reservas WHERE fecha = $1 AND hora = $2 AND estado = 'CONFIRMADA' ORDER BY zona, mesa",
            [fecha, hora]);
        res.json(rows);
    } catch (e) { next(e); }
});

// READ: listar reservas (opcional: ?fecha=2026-12-20)
router.get('/', async (req, res, next) => {
    try {
        const { fecha } = req.query;
        const { rows } = fecha
            ? await pool.query(`SELECT ${COLUMNAS} FROM reservas WHERE fecha = $1 ORDER BY reservas.hora`, [fecha])
            : await pool.query(`SELECT ${COLUMNAS} FROM reservas ORDER BY reservas.fecha, reservas.hora`);
        res.json(rows.map(reservaJson));
    } catch (e) { next(e); }
});

// READ: una reserva
router.get('/:id', async (req, res, next) => {
    try {
        const { rows } = await pool.query(
            `SELECT ${COLUMNAS} FROM reservas WHERE id = $1`, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Reserva no encontrada' });
        res.json(reservaJson(rows[0]));
    } catch (e) { next(e); }
});

// CREATE: confirmar reserva (no permite reservar una mesa ya ocupada)
router.post('/', async (req, res, next) => {
    try {
        const error = validarReserva(req.body);
        if (error) return res.status(400).json({ message: error });
        const { nombre, zona, mesa, fecha, hora, personas } = req.body;

        const ocupada = await pool.query(
            "SELECT 1 FROM reservas WHERE zona = $1 AND mesa = $2 AND fecha = $3 AND hora = $4 AND estado = 'CONFIRMADA'",
            [zona, mesa, fecha, hora]);
        if (ocupada.rows.length > 0) {
            return res.status(409).json({ message: `La mesa ${mesa} de ${zona} ya está reservada a esa hora` });
        }

        const { rows } = await pool.query(
            `INSERT INTO reservas (nombre, zona, mesa, fecha, hora, personas)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNAS}`,
            [nombre, zona, mesa, fecha, hora, personas]);
        res.status(201).json(reservaJson(rows[0]));
    } catch (e) { mesaOcupadaOError(e, res, next); }
});

// UPDATE: cambiar datos de la reserva
router.put('/:id', async (req, res, next) => {
    try {
        const error = validarReserva(req.body);
        if (error) return res.status(400).json({ message: error });
        const { nombre, zona, mesa, fecha, hora, personas } = req.body;

        const ocupada = await pool.query(
            "SELECT 1 FROM reservas WHERE zona = $1 AND mesa = $2 AND fecha = $3 AND hora = $4 AND estado = 'CONFIRMADA' AND id <> $5",
            [zona, mesa, fecha, hora, req.params.id]);
        if (ocupada.rows.length > 0) {
            return res.status(409).json({ message: `La mesa ${mesa} de ${zona} ya está reservada a esa hora` });
        }

        const { rows } = await pool.query(
            `UPDATE reservas SET nombre = $1, zona = $2, mesa = $3, fecha = $4, hora = $5, personas = $6
             WHERE id = $7 RETURNING ${COLUMNAS}`,
            [nombre, zona, mesa, fecha, hora, personas, req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Reserva no encontrada' });
        res.json(reservaJson(rows[0]));
    } catch (e) { mesaOcupadaOError(e, res, next); }
});

// DELETE: cancelar reserva
router.delete('/:id', async (req, res, next) => {
    try {
        const { rowCount } = await pool.query('DELETE FROM reservas WHERE id = $1', [req.params.id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Reserva no encontrada' });
        res.json({ message: 'Reserva cancelada' });
    } catch (e) { next(e); }
});

module.exports = router;
