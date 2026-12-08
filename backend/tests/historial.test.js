// Módulo 1.7: historial de pedidos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar, cerrar, api, sql, registrar } from './helpers.js';

before(iniciar);
after(cerrar);

const comprar = (token, libro_id, cantidad) => api('POST', '/pedidos', { token, cuerpo: { libro_id, cantidad } });

test('requiere sesión', async () => {
  assert.equal((await api('GET', '/pedidos/usuario')).status, 401);
});

test('un usuario sin compras recibe una lista vacía', async () => {
  const { token } = await registrar();
  const r = await api('GET', '/pedidos/usuario', { token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.cuerpo, []);
});

test('lista los pedidos con sus ítems y totales, el más reciente primero', async () => {
  const { token } = await registrar();
  const primero = await comprar(token, 4, 1);
  await api('POST', '/carrito', { token, cuerpo: { libro_id: 8, cantidad: 1 } });
  await api('POST', '/carrito', { token, cuerpo: { libro_id: 18, cantidad: 2 } });
  const segundo = await api('POST', '/pedidos', { token });

  const r = await api('GET', '/pedidos/usuario', { token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.cuerpo.map((p) => p.id), [segundo.cuerpo.id, primero.cuerpo.id]);

  const [reciente, antiguo] = r.cuerpo;
  assert.equal(reciente.total, 320000 + 2 * 85000);
  assert.equal(reciente.items.length, 2);
  assert.deepEqual(reciente.items.map((i) => i.titulo).sort(), ['Don Quijote de la Mancha', 'El principito']);
  assert.equal(antiguo.total, 98000);
  assert.deepEqual(antiguo.items.map((i) => [i.titulo, i.cantidad, i.precio_unitario]), [['Pedro Páramo', 1, 98000]]);
  assert.ok(reciente.creado_en);
});

test('cada usuario ve solo sus pedidos', async () => {
  const ana = await registrar('Ana');
  const luis = await registrar('Luis');
  await comprar(ana.token, 13, 1);
  await comprar(luis.token, 14, 1);
  const deAna = (await api('GET', '/pedidos/usuario', { token: ana.token })).cuerpo;
  const deLuis = (await api('GET', '/pedidos/usuario', { token: luis.token })).cuerpo;
  assert.equal(deAna.length, 1);
  assert.equal(deAna[0].items[0].titulo, '1984');
  assert.equal(deLuis.length, 1);
  assert.equal(deLuis[0].items[0].titulo, 'Un mundo feliz');
});

test('el historial conserva el precio de cuando se compró', async () => {
  const { token } = await registrar();
  await comprar(token, 15, 1);
  await sql('UPDATE libros SET precio = 500000 WHERE id = 15');
  const [pedido] = (await api('GET', '/pedidos/usuario', { token })).cuerpo;
  assert.equal(pedido.items[0].precio_unitario, 112000);
  assert.equal(pedido.total, 112000);
});
