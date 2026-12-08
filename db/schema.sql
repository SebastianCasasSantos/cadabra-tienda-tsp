-- Esquema de Cadabra. Se puede ejecutar varias veces (recrea las tablas).
DROP TABLE IF EXISTS libros;

CREATE TABLE libros (
  id          SERIAL PRIMARY KEY,
  titulo      VARCHAR(200)  NOT NULL,
  autor       VARCHAR(150)  NOT NULL,
  categoria   VARCHAR(60)   NOT NULL,
  anio        INTEGER       NOT NULL,
  precio      NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
  stock       INTEGER       NOT NULL CHECK (stock >= 0),
  descripcion VARCHAR(300)  NOT NULL,
  imagen      VARCHAR(300)             -- ruta o URL de la portada (opcional)
);
