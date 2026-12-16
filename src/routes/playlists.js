// Playlists por ánimo (pantalla Música).
const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

// GET /playlists o GET /playlists?animo=ATARDECER (ATARDECER, ROMANTICO, CELEBRAR, CALMA)
router.get('/', async (req, res, next) => {
    try {
        const { animo } = req.query;
        const { rows } = animo
            ? await pool.query('SELECT * FROM playlists WHERE animo = $1 ORDER BY id', [animo.toUpperCase()])
            : await pool.query('SELECT * FROM playlists ORDER BY id');
        res.json(rows);
    } catch (e) { next(e); }
});

module.exports = router;
