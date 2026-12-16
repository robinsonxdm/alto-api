// Funciones de apoyo compartidas por las rutas.

// Convierte "/imagenes/x.jpg" en una URL completa para que Coil (AsyncImage) la cargue.
function urlImagen(req, imagen) {
    if (!imagen) return null;
    if (imagen.startsWith('http')) return imagen;
    return `${req.protocol}://${req.get('host')}${imagen}`;
}

// PostgreSQL devuelve NUMERIC como texto; lo pasamos a número para el JSON.
function aNumero(valor) {
    return valor === null || valor === undefined ? null : Number(valor);
}

function esEnteroPositivo(valor) {
    return Number.isInteger(valor) && valor > 0;
}

module.exports = { urlImagen, aNumero, esEnteroPositivo };
