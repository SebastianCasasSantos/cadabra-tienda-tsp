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

// Devuelve un libro por su id.
app.get('/libros/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  }
  try {
    const { rows } = await pool.query(
      'SELECT id, titulo, autor, categoria, anio, precio::float8 AS precio, stock, descripcion FROM libros WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Libro no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar el libro' });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API de Cadabra en http://localhost:${port}`));
