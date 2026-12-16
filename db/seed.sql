-- =========================================================
-- Datos iniciales de ALTO (se cargan solo si la base está vacía)
-- Precios en soles (S/). Son precios de ejemplo: el grupo puede cambiarlos.
-- =========================================================

-- La carta de ALTO (fotos de PLATOS-ALTO.zip)
INSERT INTO platos (nombre, descripcion, categoria, precio, stock, imagen) VALUES
('Lomo saltado al olivo',   'Lomo al wok, tomate confitado, aceituna de botija.',    'Fondos',   58.00, 20, '/imagenes/lomo-saltado.jpg'),
('Ceviche del mar',         'Pesca del día, alcaparras, aceite de oliva.',            'Entradas', 52.00, 20, '/imagenes/ceviche-del-mar.jpg'),
('Causa de pulpo',          'Papa amarilla, pulpo a la brasa, alioli de olivo.',      'Entradas', 46.00, 20, '/imagenes/causa-de-pulpo.jpg'),
('Risotto de ají amarillo', 'Langostinos, queso parmesano y albahaca.',               'Fondos',   62.00, 20, '/imagenes/risotto-aji-amarillo.jpg');

-- Red Alto: aliados propuestos (datos del PDF "Aliados propuestos", Google Maps 13/12/2026)
INSERT INTO aliados (nombre, distrito, direccion, telefono, horario, motivo, mapa_url) VALUES
('Café Ancestral Barranco', 'Barranco',  'Av. San Martín 141, Barranco, Lima', '+51 970 243 813',
 'Lun–jue y dom 8:00–23:00; vie y sáb 8:00–00:00', 'Cafetería con terraza en la azotea',
 'https://www.google.com/maps/place/?q=place_id:ChIJrQvr9PG3BZERYTb2GOhtBLU'),
('Buenavista Café', 'Miraflores', 'Malecón de la Marina, Miraflores, Lima', NULL,
 'Lun–sáb 8:00–23:00; dom 8:00–22:00', 'Frente al mar, ideal para el atardecer',
 'https://www.google.com/maps/place/?q=place_id:ChIJ2-TOCDDIBZEReQWwe7xfhBQ'),
('La Posada del Mirador', 'Barranco', 'C. la Ermita 104, Barranco, Lima', '+51 993 847 053',
 'Lun 12:00–00:00; mar–jue 8:00–00:00; vie y sáb 8:00–3:00; dom 8:00–23:00', 'Vista al mar y horario nocturno',
 'https://www.google.com/maps/place/?q=place_id:ChIJ2TD8oO23BZER9tDC0cEFbp0'),
('Acantilado de Barranco', 'Barranco', 'C. la Ermita 102, Barranco, Lima', '+51 1 247 2145',
 'Lun cerrado; mar–vie 17:00–1:00; sáb 17:00–2:00; dom 13:00–1:00', 'Ambiente de atardecer y cócteles',
 'https://www.google.com/maps/place/?q=place_id:ChIJNw5-Cu23BZERI5bsUBb2l94'),
('Saha Terraza Cocktail Bar', 'Miraflores', 'Calle Bolívar 164, Miraflores, Lima', '+51 913 538 115',
 'Lun–jue y dom 13:00–1:00; vie y sáb 13:00–2:30', 'Bar de cócteles en terraza',
 'https://www.google.com/maps/place/?q=place_id:ChIJd9DGjW3JBZERu1dfc-u56mk');

-- Productos de los aliados (de ejemplo; imagen provisional = logo de ALTO)
INSERT INTO productos_aliado (aliado_id, nombre, descripcion, precio, stock, imagen) VALUES
(1, 'Suspiro limeño con higos', 'Manjar blanco, merengue al oporto e higos.',   18.00, 15, '/imagenes/alto-logo.png'),
(1, 'Café pasado de altura',    'Café peruano de altura, filtrado.',            12.00, 30, '/imagenes/alto-logo.png'),
(2, 'Cheesecake de maracuyá',   'Base crocante y coulis de maracuyá.',          20.00, 12, '/imagenes/alto-logo.png'),
(2, 'Limonada frozen',          'Limonada frapeada con hierbabuena.',           14.00, 25, '/imagenes/alto-logo.png'),
(3, 'Picarones',                'Con miel de chancaca.',                        22.00, 15, '/imagenes/alto-logo.png'),
(3, 'Chilcano de maracuyá',     'Pisco, ginger ale y maracuyá.',                26.00, 20, '/imagenes/alto-logo.png'),
(4, 'Pisco sour',               'Clásico peruano con amargo de angostura.',     32.00, 20, '/imagenes/alto-logo.png'),
(4, 'Tequeños de queso',        'Con salsa de palta.',                          24.00, 15, '/imagenes/alto-logo.png'),
(5, 'Mojito de hierbabuena',    'Ron, lima y hierbabuena fresca.',              30.00, 20, '/imagenes/alto-logo.png'),
(5, 'Tabla de quesos',          'Quesos madurados, frutos secos y miel.',       45.00, 10, '/imagenes/alto-logo.png');

-- Playlists por ánimo (pantalla Música)
INSERT INTO playlists (nombre, genero, animo) VALUES
('Hora dorada',     'Bossa nova y jazz suave', 'ATARDECER'),
('Brisa marina',    'Chill mediterráneo',      'ATARDECER'),
('Cielo naranja',   'Soul tranquilo',          'ATARDECER'),
('Luna en Barranco','Boleros y jazz vocal',    'ROMANTICO'),
('Velas y vino',    'R&B suave',               'ROMANTICO'),
('Brindis en lo alto','Funk y disco',          'CELEBRAR'),
('Noche de fiesta', 'Latin house',             'CELEBRAR'),
('Marea baja',      'Lo-fi y acústico',        'CALMA'),
('Neblina limeña',  'Ambient y piano',         'CALMA');
