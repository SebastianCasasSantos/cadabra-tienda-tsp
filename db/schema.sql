-- Esquema de Cadabra. Se puede ejecutar varias veces (recrea las tablas).
DROP TABLE IF EXISTS pedido_items;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS carrito;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS libros;

CREATE TABLE libros (
  id          SERIAL PRIMARY KEY,
  titulo      VARCHAR(200)  NOT NULL,
  autor       VARCHAR(150)  NOT NULL,
  categoria   VARCHAR(60)   NOT NULL,
  anio        INTEGER       NOT NULL,
  precio      NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
  stock       INTEGER       NOT NULL CHECK (stock >= 0),
  descripcion VARCHAR(300)  NOT NULL,           -- resumen corto (listas y búsquedas)
  descripcion_larga TEXT    NOT NULL,           -- descripción ampliada (ficha del libro)
  imagen      VARCHAR(300)             -- ruta o URL de la portada (opcional)
);

CREATE TABLE usuarios (
  id            SERIAL PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,   -- contraseña cifrada con bcrypt, nunca en texto plano
  creado_en     TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Carro de compras: una fila por libro y usuario, con la cantidad.
CREATE TABLE carrito (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  libro_id   INTEGER NOT NULL REFERENCES libros(id),
  cantidad   INTEGER NOT NULL CHECK (cantidad > 0),
  PRIMARY KEY (usuario_id, libro_id)
);

-- Pedidos: cada pedido guarda sus ítems con el precio al momento de la compra.
CREATE TABLE pedidos (
  id         SERIAL PRIMARY KEY,
  usuario_id INTEGER       NOT NULL REFERENCES usuarios(id),
  total      NUMERIC(10,2) NOT NULL,
  creado_en  TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE TABLE pedido_items (
  pedido_id       INTEGER       NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  libro_id        INTEGER       NOT NULL REFERENCES libros(id),
  cantidad        INTEGER       NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (pedido_id, libro_id)
);
