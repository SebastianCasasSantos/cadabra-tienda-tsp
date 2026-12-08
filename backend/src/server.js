import express from 'express';
import { pool } from './db.js';

const app = express();

// Lista los libros del catálogo. Con ?q=texto busca por título o autor
// (coincidencia parcial, sin distinguir mayúsculas).
app.get('/libros', async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  try {
    let sql = 'SELECT id, titulo, autor, categoria, anio, precio::float8 AS precio, stock, descripcion FROM libros';
    const params = [];
    if (q) {
      // Se escapan % y _ para que se busquen como texto normal.
      params.push(`%${q.replace(/[\\%_]/g, '\\$&')}%`);
      sql += ' WHERE titulo ILIKE $1 OR autor ILIKE $1';
    }
    const { rows } = await pool.query(sql + ' ORDER BY id', params);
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
