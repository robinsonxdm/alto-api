// Conexión a la base de datos PostgreSQL.
// En la nube (Render) la dirección llega en la variable de entorno DATABASE_URL.
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    console.error('Falta la variable de entorno DATABASE_URL');
    process.exit(1);
}

const esLocal = /localhost|127\.0\.0\.1/.test(connectionString);
let poolActual = null;

// Crea el pool de conexiones. En la nube se usa conexión segura (SSL).
function crearPool(usarSsl) {
    const nuevo = new Pool({
        connectionString,
        ssl: usarSsl ? { rejectUnauthorized: false } : false
    });
    // Si la base de datos corta una conexión inactiva, se registra sin tumbar la API
    nuevo.on('error', err => console.error('Conexión inactiva con error:', err.message));
    return nuevo;
}

// Las rutas usan pool.query(...) y pool.connect()
const pool = {
    query: (...args) => poolActual.query(...args),
    connect: () => poolActual.connect()
};

// Crea las tablas y carga los datos iniciales la primera vez.
async function inicializarBaseDeDatos() {
    poolActual = crearPool(!esLocal);
    try {
        await poolActual.query('SELECT 1');
    } catch (err) {
        // Si el servidor no acepta SSL (red interna), se reintenta sin SSL
        if (/does not support SSL/i.test(err.message)) {
            await poolActual.end();
            poolActual = crearPool(false);
            await poolActual.query('SELECT 1');
        } else {
            throw err;
        }
    }

    const schema = fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
    await poolActual.query(schema);

    const { rows } = await poolActual.query('SELECT COUNT(*)::int AS total FROM platos');
    if (rows[0].total === 0) {
        const seed = fs.readFileSync(path.join(__dirname, '../../db/seed.sql'), 'utf8');
        await poolActual.query(seed);
        console.log('Datos iniciales de ALTO cargados');
    }
}

module.exports = { pool, inicializarBaseDeDatos };
