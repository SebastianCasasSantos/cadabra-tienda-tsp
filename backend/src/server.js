import express from 'express';
import { pool } from './db.js';
import auth from './auth.js';
import carrito from './carrito.js';
import pedidos from './pedidos.js';

const app = express();
app.use(express.json());
app.use('/auth', auth);
app.use('/carrito', carrito);
app.use('/pedidos', pedidos);

const COLUMNAS = 'id, titulo, autor, categoria, anio, precio::float8 AS precio, stock, descripcion, imagen';
// Escapa % y _ para que se busquen como texto normal en un LIKE.
const escapar = (texto) => texto.replace(/[\\%_]/g, '\\$&');

// Lista los libros del catálogo. Con ?q=texto busca por título o autor
// (coincidencia parcial, sin distinguir mayúsculas).
app.get('/libros', async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  try {
    let sql = `SELECT ${COLUMNAS} FROM libros`;
    const params = [];
    if (q) {
      params.push(`%${escapar(q)}%`);
      sql += ' WHERE titulo ILIKE $1 OR autor ILIKE $1';
    }
    const { rows } = await pool.query(sql + ' ORDER BY id', params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar los libros' });
  }
});

// Búsqueda avanzada: combina filtros opcionales (todos con AND).
// ?categoria= &autor= &anio_min= &anio_max= &precio_min= &precio_max= &solo_disponibles=true
app.get('/libros/filtro', async (req, res) => {
  const { categoria, autor, solo_disponibles } = req.query;
  const condiciones = [];
  const params = [];
  const agregar = (sql, valor) => {
    params.push(valor);
    condiciones.push(sql.replace('?', `$${params.length}`));
  };

  if (categoria) agregar('LOWER(categoria) = LOWER(?)', String(categoria).trim());
  if (autor) agregar('autor ILIKE ?', `%${escapar(String(autor).trim())}%`);

  const numericos = [
    ['anio_min', 'anio >= ?'], ['anio_max', 'anio <= ?'],
    ['precio_min', 'precio >= ?'], ['precio_max', 'precio <= ?'],
  ];
  for (const [nombre, sql] of numericos) {
    const crudo = req.query[nombre];
    if (crudo === undefined || crudo === '') continue;
    const valor = Number(crudo);
    if (!Number.isFinite(valor)) {
      return res.status(400).json({ error: `${nombre} debe ser un número` });
    }
    agregar(sql, valor);
  }
  if (solo_disponibles === 'true') condiciones.push('stock > 0');

  try {
    const where = condiciones.length ? ` WHERE ${condiciones.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM libros${where} ORDER BY id`, params);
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
      `SELECT ${COLUMNAS}, descripcion_larga FROM libros WHERE id = $1`, [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Libro no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar el libro' });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API de Cadabra en http://localhost:${port}`));
