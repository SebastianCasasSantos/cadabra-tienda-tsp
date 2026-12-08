// Módulo 1.6: carro de compras.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar, cerrar, api, sql, registrar } from './helpers.js';

before(iniciar);
after(cerrar);

const agregar = (token, libro_id, cantidad) => api('POST', '/carrito', { token, cuerpo: { libro_id, cantidad } });

test('un carro nuevo está vacío', async () => {
  const { token } = await registrar();
  const r = await api('GET', '/carrito', { token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.cuerpo, { items: [], cantidad_articulos: 0, total: 0 });
});

test('agrega libros y calcula la cantidad de artículos y el total', async () => {
  const { token } = await registrar();
  await agregar(token, 4, 2);      // Pedro Páramo, 98.000 c/u
  const r = await agregar(token, 18, 1); // El principito, 85.000
  assert.equal(r.status, 201);
  assert.equal(r.cuerpo.items.length, 2);
  assert.equal(r.cuerpo.cantidad_articulos, 3);
  assert.equal(r.cuerpo.total, 2 * 98000 + 85000);
  const linea = r.cuerpo.items.find((i) => i.libro_id === 4);
  assert.equal(linea.cantidad, 2);
  assert.equal(linea.subtotal, 196000);
});

test('agregar un libro que ya está suma la cantidad', async () => {
  const { token } = await registrar();
  await agregar(token, 4, 2);
  const r = await agregar(token, 4, 1);
  assert.equal(r.cuerpo.items.length, 1);
  assert.equal(r.cuerpo.items[0].cantidad, 3);
});

test('la cantidad por defecto es 1', async () => {
  const { token } = await registrar();
  const r = await api('POST', '/carrito', { token, cuerpo: { libro_id: 4 } });
  assert.equal(r.cuerpo.cantidad_articulos, 1);
});

test('no deja superar el stock disponible', async () => {
  const { token } = await registrar();
  const { rows } = await sql('SELECT stock FROM libros WHERE id = 3');
  const stock = rows[0].stock;
  assert.equal((await agregar(token, 3, stock + 1)).status, 409);
  assert.equal((await agregar(token, 3, stock)).status, 201);
  assert.equal((await agregar(token, 3, 1)).status, 409);
  assert.equal((await api('GET', '/carrito', { token })).cuerpo.items[0].cantidad, stock);
});

test('valida el libro y la cantidad', async () => {
  const { token } = await registrar();
  assert.equal((await agregar(token, 99999, 1)).status, 404);
  for (const [libro, cantidad] of [[4, 0], [4, -1], [4, 1.5], ['x', 1], [0, 1]]) {
    assert.equal((await agregar(token, libro, cantidad)).status, 400, `${libro}, ${cantidad}`);
  }
});

test('quita un libro del carro y recalcula el total', async () => {
  const { token } = await registrar();
  await agregar(token, 4, 3);
  await agregar(token, 18, 1);
  const r = await api('DELETE', '/carrito/4', { token });
  assert.equal(r.status, 200);
  assert.equal(r.cuerpo.cantidad_articulos, 1);
  assert.equal(r.cuerpo.total, 85000);
  const vacio = await api('DELETE', '/carrito/18', { token });
  assert.deepEqual(vacio.cuerpo, { items: [], cantidad_articulos: 0, total: 0 });
});

test('quitar un libro que no está en el carro da 404; un id inválido da 400', async () => {
  const { token } = await registrar();
  assert.equal((await api('DELETE', '/carrito/4', { token })).status, 404);
  assert.equal((await api('DELETE', '/carrito/abc', { token })).status, 400);
});

test('cada usuario ve solo su carro', async () => {
  const ana = await registrar('Ana');
  const luis = await registrar('Luis');
  await agregar(ana.token, 4, 2);
  assert.equal((await api('GET', '/carrito', { token: luis.token })).cuerpo.cantidad_articulos, 0);
  assert.equal((await api('DELETE', '/carrito/4', { token: luis.token })).status, 404);
  assert.equal((await api('GET', '/carrito', { token: ana.token })).cuerpo.cantidad_articulos, 2);
});
