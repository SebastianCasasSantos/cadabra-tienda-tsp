// Módulos 1.5 (compra) y 1.7 (historial). Requieren sesión iniciada.
//   POST /pedidos { libro_id, cantidad }  -> compra por artículo
//   POST /pedidos (sin cuerpo)            -> compra todo el carro
//   GET  /pedidos/usuario                 -> historial de pedidos del usuario
import { Router } from 'express';
import { pool } from './db.js';
import { requerirSesion } from './auth.js';

const router = Router();
router.use(requerirSesion);

class ErrorHttp extends Error {
  constructor(status, mensaje) { super(mensaje); this.status = status; }
}

router.post('/', async (req, res) => {
  const delCarro = req.body?.libro_id === undefined && req.body?.cantidad === undefined;
  let pedidoItems; // [{ libro_id, cantidad }] si se compra un artículo

  if (!delCarro) {
    const libroId = Number(req.body.libro_id);
    const cantidad = Number(req.body.cantidad);
    if (!Number.isInteger(libroId) || libroId < 1 || !Number.isInteger(cantidad) || cantidad < 1) {
      return res.status(400).json({ error: 'Indica el libro y una cantidad (enteros positivos)' });
    }
    pedidoItems = [{ libro_id: libroId, cantidad }];
  }

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    if (delCarro) {
      // Se ordena por libro para que dos compras simultáneas bloqueen en el mismo orden.
      const carro = await cliente.query('SELECT libro_id, cantidad FROM carrito WHERE usuario_id = $1 ORDER BY libro_id', [req.usuario.id]);
      if (carro.rows.length === 0) throw new ErrorHttp(400, 'Tu carro está vacío');
      pedidoItems = carro.rows;
    }

    const pedido = await cliente.query('INSERT INTO pedidos (usuario_id, total) VALUES ($1, 0) RETURNING id, creado_en', [req.usuario.id]);
    const pedidoId = pedido.rows[0].id;
    const items = [];

    for (const { libro_id: libroId, cantidad } of pedidoItems) {
      // Descuenta el stock en una sola instrucción: si no alcanza no se modifica nada,
      // así el stock nunca queda en negativo aunque dos personas compren a la vez.
      const descuento = await cliente.query(
        'UPDATE libros SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING titulo, precio, precio::float8 AS precio_num', [libroId, cantidad]);
      if (descuento.rows.length === 0) {
        const libro = await cliente.query('SELECT titulo, stock FROM libros WHERE id = $1', [libroId]);
        if (libro.rows.length === 0) throw new ErrorHttp(404, 'Libro no encontrado');
        throw new ErrorHttp(409, `Solo hay ${libro.rows[0].stock} ejemplar(es) de «${libro.rows[0].titulo}»`);
      }
      await cliente.query(
        'INSERT INTO pedido_items (pedido_id, libro_id, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
        [pedidoId, libroId, cantidad, descuento.rows[0].precio]);
      items.push({ libro_id: libroId, titulo: descuento.rows[0].titulo, cantidad, precio_unitario: descuento.rows[0].precio_num });
    }

    // El total se calcula en la base (numérico exacto) a partir de los ítems guardados.
    const total = await cliente.query(
      `UPDATE pedidos SET total = (SELECT SUM(cantidad * precio_unitario) FROM pedido_items WHERE pedido_id = $1)
        WHERE id = $1 RETURNING total::float8 AS total`, [pedidoId]);

    if (delCarro) await cliente.query('DELETE FROM carrito WHERE usuario_id = $1', [req.usuario.id]);

    await cliente.query('COMMIT');
    res.status(201).json({ id: pedidoId, total: total.rows[0].total, creado_en: pedido.rows[0].creado_en, items });
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    if (err instanceof ErrorHttp) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Error al registrar el pedido' });
  } finally {
    cliente.release();
  }
});

// Historial: los pedidos del usuario, del más reciente al más antiguo, con sus ítems.
router.get('/usuario', async (req, res) => {
  try {
    const pedidos = await pool.query(
      'SELECT id, total::float8 AS total, creado_en FROM pedidos WHERE usuario_id = $1 ORDER BY id DESC', [req.usuario.id]);
    const items = await pool.query(
      `SELECT pi.pedido_id, pi.libro_id, l.titulo, pi.cantidad, pi.precio_unitario::float8 AS precio_unitario
         FROM pedido_items pi
         JOIN pedidos p ON p.id = pi.pedido_id
         JOIN libros l ON l.id = pi.libro_id
        WHERE p.usuario_id = $1 ORDER BY pi.pedido_id, l.titulo`, [req.usuario.id]);
    res.json(pedidos.rows.map((p) => ({
      ...p,
      items: items.rows.filter((i) => i.pedido_id === p.id).map(({ pedido_id, ...resto }) => resto),
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar los pedidos' });
  }
});

export default router;
