// =========================================================
// API REST propia de ALTO · Rooftop mediterráneo en Lima
// Tecnología: Node.js + Express + PostgreSQL (desplegada en Render)
// =========================================================
const path = require('path');
const express = require('express');
const { inicializarBaseDeDatos } = require('./config/db');

const app = express();
app.set('trust proxy', true);   // Render atiende por HTTPS delante del servidor
app.use(express.json());

// Fotos de los platos: https://<tu-api>/imagenes/lomo-saltado.jpg
app.use('/imagenes', express.static(path.join(__dirname, '../public/imagenes')));

// Endpoints
app.get('/', (req, res) => {
    res.json({
        api: 'ALTO · Rooftop mediterráneo en Lima',
        estado: 'activa',
        endpoints: ['/platos', '/aliados', '/pedidos', '/reservas', '/playlists']
    });
});
app.use('/platos', require('./routes/platos'));
app.use('/aliados', require('./routes/aliados'));
app.use('/pedidos', require('./routes/pedidos'));
app.use('/reservas', require('./routes/reservas'));
app.use('/playlists', require('./routes/playlists'));

// Ruta inexistente -> 404
app.use((req, res) => res.status(404).json({ message: 'Ruta no encontrada' }));

// JSON mal formado -> 400; cualquier otro error -> 500
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON inválido' });
    // Códigos de PostgreSQL: dato con formato inválido o fecha/hora inexistente (ej. 30 de febrero)
    if (['22P02', '22007', '22008'].includes(err.code)) return res.status(400).json({ message: 'Dato con formato inválido' });
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;

inicializarBaseDeDatos()
    .then(() => app.listen(PORT, '0.0.0.0', () => console.log(`API ALTO escuchando en el puerto ${PORT}`)))
    .catch(err => {
        console.error('No se pudo conectar a la base de datos:', err.message);
        process.exit(1);
    });
