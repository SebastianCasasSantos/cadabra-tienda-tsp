// Módulo 1.5: compra por artículo (POST /pedidos con el libro y la cantidad). Requiere sesión iniciada.
import { Router } from 'express';
import { pool } from './db.js';
import { requerirSesion } from './auth.js';

const router = Router();
router.use(requerirSesion);

class ErrorHttp extends Error {
  constructor(status, mensaje) { super(mensaje); this.status = status; }
}

router.post('/', async (req, res) => {
  const libroId = Number(req.body?.libro_id);
  const cantidad = Number(req.body?.cantidad);
  if (!Number.isInteger(libroId) || libroId < 1 || !Number.isInteger(cantidad) || cantidad < 1) {
    return res.status(400).json({ error: 'Indica el libro y una cantidad (enteros positivos)' });
  }

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    // Descuenta el stock en una sola instrucción: si no alcanza no se modifica nada,
    // así el stock nunca queda en negativo aunque dos personas compren a la vez.
    const descuento = await cliente.query(
      'UPDATE libros SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING titulo, precio::float8 AS precio', [libroId, cantidad]);
    if (descuento.rows.length === 0) {
      const libro = await cliente.query('SELECT titulo, stock FROM libros WHERE id = $1', [libroId]);
      if (libro.rows.length === 0) throw new ErrorHttp(404, 'Libro no encontrado');
      throw new ErrorHttp(409, `Solo hay ${libro.rows[0].stock} ejemplar(es) de «${libro.rows[0].titulo}»`);
    }

    const pedido = await cliente.query(
      `INSERT INTO pedidos (usuario_id, total) SELECT $1, precio * $3 FROM libros WHERE id = $2
       RETURNING id, total::float8 AS total, creado_en`, [req.usuario.id, libroId, cantidad]);
    await cliente.query(
      'INSERT INTO pedido_items (pedido_id, libro_id, cantidad, precio_unitario) SELECT $1, id, $3, precio FROM libros WHERE id = $2',
      [pedido.rows[0].id, libroId, cantidad]);

    await cliente.query('COMMIT');
    const { titulo, precio } = descuento.rows[0];
    res.status(201).json({ ...pedido.rows[0], items: [{ libro_id: libroId, titulo, cantidad, precio_unitario: precio }] });
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    if (err instanceof ErrorHttp) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Error al registrar el pedido' });
  } finally {
    cliente.release();
  }
});

export default router;
