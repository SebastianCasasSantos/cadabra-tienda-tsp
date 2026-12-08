// Módulo 1.1: registro e inicio de sesión.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar, cerrar, api, sql, registrar } from './helpers.js';

before(iniciar);
after(cerrar);

const nuevo = { nombre: 'Ana Pérez', email: 'ana@correo.com', password: 'secreto1' };

test('registra un usuario y devuelve su token', async () => {
  const r = await api('POST', '/auth/register', { cuerpo: nuevo });
  assert.equal(r.status, 201);
  assert.equal(r.cuerpo.usuario.email, 'ana@correo.com');
  assert.ok(r.cuerpo.token);
  assert.equal(r.cuerpo.usuario.password_hash, undefined);
});

test('la contraseña se guarda cifrada, no en texto plano', async () => {
  const { rows } = await sql('SELECT password_hash FROM usuarios WHERE email = $1', ['ana@correo.com']);
  assert.notEqual(rows[0].password_hash, 'secreto1');
  assert.match(rows[0].password_hash, /^\$2[aby]\$/);
});

test('rechaza un correo repetido, aunque cambien las mayúsculas', async () => {
  const r = await api('POST', '/auth/register', { cuerpo: { ...nuevo, email: 'ANA@Correo.com' } });
  assert.equal(r.status, 409);
});

test('rechaza datos inválidos al registrarse', async () => {
  const casos = [
    {},
    { nombre: 'X', email: 'x@y.co' },
    { nombre: '', email: 'x@y.co', password: 'secreto1' },
    { nombre: 'X', email: 'no-es-correo', password: 'secreto1' },
    { nombre: 'X', email: 'x@y.co', password: '123' },
  ];
  for (const cuerpo of casos) {
    assert.equal((await api('POST', '/auth/register', { cuerpo })).status, 400, JSON.stringify(cuerpo));
  }
});

test('inicia sesión con las credenciales correctas', async () => {
  const r = await api('POST', '/auth/login', { cuerpo: { email: 'Ana@correo.com', password: 'secreto1' } });
  assert.equal(r.status, 200);
  assert.ok(r.cuerpo.token);
  assert.equal(r.cuerpo.usuario.nombre, 'Ana Pérez');
});

test('rechaza contraseña incorrecta o correo inexistente con el mismo mensaje', async () => {
  const mala = await api('POST', '/auth/login', { cuerpo: { email: 'ana@correo.com', password: 'otra-clave' } });
  const inexistente = await api('POST', '/auth/login', { cuerpo: { email: 'nadie@correo.com', password: 'secreto1' } });
  assert.equal(mala.status, 401);
  assert.equal(inexistente.status, 401);
  assert.equal(mala.cuerpo.error, inexistente.cuerpo.error);
});

test('exige correo y contraseña al iniciar sesión', async () => {
  assert.equal((await api('POST', '/auth/login', { cuerpo: { email: 'ana@correo.com' } })).status, 400);
  assert.equal((await api('POST', '/auth/login')).status, 400);
});

test('las rutas protegidas rechazan peticiones sin sesión o con token falso', async () => {
  assert.equal((await api('GET', '/carrito')).status, 401);
  assert.equal((await api('GET', '/carrito', { token: 'falso' })).status, 401);
  assert.equal((await api('POST', '/pedidos', { cuerpo: { libro_id: 1, cantidad: 1 } })).status, 401);
});

test('un token de un usuario que ya no existe se rechaza con 401', async () => {
  const { id, token } = await registrar();
  assert.equal((await api('GET', '/carrito', { token })).status, 200);
  await sql('DELETE FROM usuarios WHERE id = $1', [id]);
  assert.equal((await api('GET', '/carrito', { token })).status, 401);
});
