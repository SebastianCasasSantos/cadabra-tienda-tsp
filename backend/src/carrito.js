// Módulo 1.6: carro de compras (GET, POST y DELETE /carrito). Requiere sesión iniciada.
import { Router } from 'express';
import { pool } from './db.js';
import { requerirSesion } from './auth.js';

const router = Router();
router.use(requerirSesion);

// Contenido del carro con la cantidad de artículos y el total a pagar.
async function leerCarrito(usuarioId) {
  const { rows } = await pool.query(
    `SELECT l.id AS libro_id, l.titulo, l.autor, l.imagen, l.stock, c.cantidad,
            l.precio::float8 AS precio, (c.cantidad * l.precio)::float8 AS subtotal
       FROM carrito c JOIN libros l ON l.id = c.libro_id
      WHERE c.usuario_id = $1 ORDER BY l.titulo`, [usuarioId]);
  const total = await pool.query(
    `SELECT COALESCE(SUM(c.cantidad), 0)::int AS cantidad_articulos,
            COALESCE(SUM(c.cantidad * l.precio), 0)::float8 AS total
       FROM carrito c JOIN libros l ON l.id = c.libro_id WHERE c.usuario_id = $1`, [usuarioId]);
  return { items: rows, ...total.rows[0] };
}

router.get('/', async (req, res) => {
  try {
    res.json(await leerCarrito(req.usuario.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar el carro' });
  }
});

// Agrega un libro al carro. Si ya estaba, suma la cantidad (sin pasar del stock).
router.post('/', async (req, res) => {
  const libroId = Number(req.body?.libro_id);
  const cantidad = Number(req.body?.cantidad ?? 1);
  if (!Number.isInteger(libroId) || libroId < 1 || !Number.isInteger(cantidad) || cantidad < 1) {
    return res.status(400).json({ error: 'libro_id y cantidad deben ser enteros positivos' });
  }

  try {
    const libro = await pool.query('SELECT titulo, stock FROM libros WHERE id = $1', [libroId]);
    if (libro.rows.length === 0) return res.status(404).json({ error: 'Libro no encontrado' });

    const actual = await pool.query('SELECT cantidad FROM carrito WHERE usuario_id = $1 AND libro_id = $2', [req.usuario.id, libroId]);
    const nueva = (actual.rows[0]?.cantidad ?? 0) + cantidad;
    if (nueva > libro.rows[0].stock) {
      return res.status(409).json({ error: `Solo hay ${libro.rows[0].stock} ejemplar(es) de «${libro.rows[0].titulo}»` });
    }

    await pool.query(
      `INSERT INTO carrito (usuario_id, libro_id, cantidad) VALUES ($1, $2, $3)
       ON CONFLICT (usuario_id, libro_id) DO UPDATE SET cantidad = EXCLUDED.cantidad`,
      [req.usuario.id, libroId, nueva]);
    res.status(201).json(await leerCarrito(req.usuario.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al agregar al carro' });
  }
});

// Quita un libro del carro (todas sus unidades).
router.delete('/:libro_id', async (req, res) => {
  const libroId = Number(req.params.libro_id);
  if (!Number.isInteger(libroId) || libroId < 1) {
    return res.status(400).json({ error: 'El id del libro debe ser un entero positivo' });
  }
  try {
    const borrado = await pool.query('DELETE FROM carrito WHERE usuario_id = $1 AND libro_id = $2', [req.usuario.id, libroId]);
    if (borrado.rowCount === 0) return res.status(404).json({ error: 'Ese libro no está en tu carro' });
    res.json(await leerCarrito(req.usuario.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al quitar del carro' });
  }
});

export default router;
