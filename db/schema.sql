-- =========================================================
-- ALTO · Rooftop mediterráneo en Lima
-- Esquema de la base de datos (PostgreSQL)
-- =========================================================

-- Platos de la carta de ALTO
CREATE TABLE IF NOT EXISTS platos (
    id           SERIAL PRIMARY KEY,
    nombre       VARCHAR(100)  NOT NULL,
    descripcion  VARCHAR(255)  NOT NULL,
    categoria    VARCHAR(50)   NOT NULL DEFAULT 'Fondos',
    precio       NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
    stock        INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    imagen       VARCHAR(255),
    disponible   BOOLEAN       NOT NULL DEFAULT TRUE
);

-- Cafeterías aliadas de la Red Alto
CREATE TABLE IF NOT EXISTS aliados (
    id         SERIAL PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL,
    distrito   VARCHAR(50)  NOT NULL,
    direccion  VARCHAR(150) NOT NULL,
    telefono   VARCHAR(30),               -- puede no tener teléfono
    horario    VARCHAR(150) NOT NULL,
    motivo     VARCHAR(150) NOT NULL,     -- "por qué encaja"
    mapa_url   VARCHAR(255)
);

-- Productos que venden los aliados (lo que ALTO no tiene en su cocina)
CREATE TABLE IF NOT EXISTS productos_aliado (
    id           SERIAL PRIMARY KEY,
    aliado_id    INTEGER       NOT NULL REFERENCES aliados(id) ON DELETE CASCADE,
    nombre       VARCHAR(100)  NOT NULL,
    descripcion  VARCHAR(255)  NOT NULL,
    precio       NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
    stock        INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    imagen       VARCHAR(255)
);

-- Clientes: se registran al confirmar su primera compra (sin login, con nombre y teléfono)
CREATE TABLE IF NOT EXISTS clientes (
    id        SERIAL PRIMARY KEY,
    nombre    VARCHAR(100) NOT NULL,
    telefono  VARCHAR(30)  NOT NULL UNIQUE,
    creado    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Pedidos (cabecera). Una sola cuenta: platos de ALTO + productos de aliados
CREATE TABLE IF NOT EXISTS pedidos (
    id          SERIAL PRIMARY KEY,
    cliente_id  INTEGER       NOT NULL REFERENCES clientes(id),
    mesa        VARCHAR(30),
    total             NUMERIC(10,2) NOT NULL,
    estado            VARCHAR(20)   NOT NULL DEFAULT 'PENDIENTE',
    fecha             TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Detalle del pedido: cada línea es un plato de ALTO o un producto de aliado
CREATE TABLE IF NOT EXISTS pedido_detalle (
    id               SERIAL PRIMARY KEY,
    pedido_id        INTEGER       NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    tipo             VARCHAR(10)   NOT NULL CHECK (tipo IN ('PLATO', 'ALIADO')),
    item_id          INTEGER       NOT NULL,
    nombre           VARCHAR(100)  NOT NULL,
    cantidad         INTEGER       NOT NULL CHECK (cantidad > 0),
    precio_unitario  NUMERIC(10,2) NOT NULL,
    subtotal         NUMERIC(10,2) NOT NULL
);

-- Reservas de mesa ("Elige tu vista")
CREATE TABLE IF NOT EXISTS reservas (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    zona        VARCHAR(10)  NOT NULL CHECK (zona IN ('BARANDA', 'LOUNGE', 'BARRA')),
    mesa        INTEGER      NOT NULL CHECK (mesa > 0),
    fecha       DATE         NOT NULL,
    hora        TIME         NOT NULL,
    personas    INTEGER      NOT NULL CHECK (personas > 0),
    estado      VARCHAR(20)  NOT NULL DEFAULT 'CONFIRMADA',
    creado      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Una mesa no puede tener dos reservas a la misma fecha y hora
CREATE UNIQUE INDEX IF NOT EXISTS reservas_mesa_unica
    ON reservas (zona, mesa, fecha, hora) WHERE estado = 'CONFIRMADA';

-- Playlists por ánimo (pantalla Música)
CREATE TABLE IF NOT EXISTS playlists (
    id      SERIAL PRIMARY KEY,
    nombre  VARCHAR(100) NOT NULL,
    genero  VARCHAR(100) NOT NULL,
    animo   VARCHAR(20)  NOT NULL
);
