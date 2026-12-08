// Módulo 1.5: compra por artículo y compra del carro.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar, cerrar, api, sql, registrar } from './helpers.js';

before(iniciar);
after(cerrar);

const stockDe = async (id) => (await sql('SELECT stock FROM libros WHERE id = $1', [id])).rows[0].stock;
const comprar = (token, libro_id, cantidad) => api('POST', '/pedidos', { token, cuerpo: { libro_id, cantidad } });
const agregar = (token, libro_id, cantidad) => api('POST', '/carrito', { token, cuerpo: { libro_id, cantidad } });

test('compra un libro: crea el pedido y descuenta el stock', async () => {
  const { token } = await registrar();
  const antes = await stockDe(1);
  const r = await comprar(token, 1, 2);
  assert.equal(r.status, 201);
  assert.equal(r.cuerpo.total, 2 * 185000);
  assert.deepEqual(r.cuerpo.items.map((i) => [i.libro_id, i.cantidad, i.precio_unitario]), [[1, 2, 185000]]);
  assert.equal(await stockDe(1), antes - 2);
});

test('no vende más de lo que hay y no modifica el stock ni crea pedidos al fallar', async () => {
  const { token } = await registrar();
  const antes = await stockDe(5);
  const pedidosAntes = (await sql('SELECT COUNT(*)::int AS n FROM pedidos')).rows[0].n;
  const r = await comprar(token, 5, antes + 1);
  assert.equal(r.status, 409);
  assert.equal(await stockDe(5), antes);
  assert.equal((await sql('SELECT COUNT(*)::int AS n FROM pedidos')).rows[0].n, pedidosAntes);
});

test('comprar el último ejemplar y repetir la compra: el stock queda en 0, nunca negativo', async () => {
  const { token } = await registrar();
  await sql('UPDATE libros SET stock = 1 WHERE id = 6');
  assert.equal((await comprar(token, 6, 1)).status, 201);
  assert.equal(await stockDe(6), 0);
  assert.equal((await comprar(token, 6, 1)).status, 409);
  assert.equal(await stockDe(6), 0);
  const { rows } = await sql('SELECT MIN(stock) AS minimo FROM libros');
  assert.ok(rows[0].minimo >= 0);
});

test('la base rechaza un stock negativo', async () => {
  await assert.rejects(() => sql('UPDATE libros SET stock = -1 WHERE id = 7'), /stock/);
});

test('dos compras simultáneas del último ejemplar: solo una se concreta', async () => {
  const a = await registrar();
  const b = await registrar();
  await sql('UPDATE libros SET stock = 1 WHERE id = 9');
  const resultados = await Promise.all([comprar(a.token, 9, 1), comprar(b.token, 9, 1)]);
  assert.deepEqual(resultados.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await stockDe(9), 0);
});

test('valida el libro y la cantidad', async () => {
  const { token } = await registrar();
  assert.equal((await comprar(token, 99999, 1)).status, 404);
  for (const [libro, cantidad] of [[1, 0], [1, -2], [1, 1.5], [1, undefined], ['x', 1]]) {
    assert.equal((await comprar(token, libro, cantidad)).status, 400, `${libro}, ${cantidad}`);
  }
  assert.equal((await api('POST', '/pedidos', { token, cuerpo: { cantidad: 2 } })).status, 400);
});

test('comprar un libro no toca el carro', async () => {
  const { token } = await registrar();
  await agregar(token, 4, 1);
  await comprar(token, 4, 1);
  assert.equal((await api('GET', '/carrito', { token })).cuerpo.cantidad_articulos, 1);
});

test('comprar el carro crea un solo pedido con todos los ítems y lo vacía', async () => {
  const { token } = await registrar();
  await agregar(token, 8, 1);   // 320.000
  await agregar(token, 18, 3);  // 85.000 x 3
  const antes = [await stockDe(8), await stockDe(18)];
  const r = await api('POST', '/pedidos', { token });
  assert.equal(r.status, 201);
  assert.equal(r.cuerpo.items.length, 2);
  assert.equal(r.cuerpo.total, 320000 + 3 * 85000);
  assert.deepEqual([await stockDe(8), await stockDe(18)], [antes[0] - 1, antes[1] - 3]);
  assert.deepEqual((await api('GET', '/carrito', { token })).cuerpo.items, []);
});

test('comprar un carro vacío da 400', async () => {
  const { token } = await registrar();
  assert.equal((await api('POST', '/pedidos', { token })).status, 400);
});

test('si a un libro del carro ya no le alcanza el stock, no se compra nada', async () => {
  const { token } = await registrar();
  await agregar(token, 10, 2);
  await agregar(token, 11, 2);
  const antes = [await stockDe(10), await stockDe(11)];
  await sql('UPDATE libros SET stock = 1 WHERE id = 11');
  const pedidosAntes = (await sql('SELECT COUNT(*)::int AS n FROM pedidos')).rows[0].n;
  const r = await api('POST', '/pedidos', { token });
  assert.equal(r.status, 409);
  assert.equal(await stockDe(10), antes[0]);   // el descuento del primero se deshizo
  assert.equal(await stockDe(11), 1);
  assert.equal((await api('GET', '/carrito', { token })).cuerpo.cantidad_articulos, 4);
  assert.equal((await sql('SELECT COUNT(*)::int AS n FROM pedidos')).rows[0].n, pedidosAntes);
});

test('el pedido guarda el precio del momento de la compra', async () => {
  const { token } = await registrar();
  const r = await comprar(token, 12, 1);
  await sql('UPDATE libros SET precio = 999999 WHERE id = 12');
  const { rows } = await sql('SELECT precio_unitario::float8 AS p FROM pedido_items WHERE pedido_id = $1', [r.cuerpo.id]);
  assert.equal(rows[0].p, 125000);
});
