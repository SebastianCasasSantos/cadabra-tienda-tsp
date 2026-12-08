import express from 'express';
import { pool } from './db.js';

const app = express();

// Lista todos los libros del catálogo.
app.get('/libros', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, titulo, autor, categoria, anio, precio::float8 AS precio, stock, descripcion FROM libros ORDER BY id');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar los libros' });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API de Cadabra en http://localhost:${port}`));
