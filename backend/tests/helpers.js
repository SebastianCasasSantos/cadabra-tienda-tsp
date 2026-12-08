// Utilidades comunes de las pruebas. Usan una base de datos APARTE (por defecto "cadabra_test"):
// cada archivo de pruebas recrea las tablas con db/schema.sql y db/seed.sql antes de empezar.
import { readFile } from 'node:fs/promises';

const url = process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/cadabra_test';
if (new URL(url).pathname === '/cadabra') {
  throw new Error('Las pruebas borran las tablas: usa una base distinta de "cadabra" (por ejemplo cadabra_test).');
}
process.env.DATABASE_URL = url; // debe fijarse antes de cargar la app

const { default: app } = await import('../src/app.js');
const { pool } = await import('../src/db.js');

let servidor;
let base;
let contador = 0;

export const sql = (texto, params) => pool.query(texto, params);

export async function iniciar() {
  const esquema = await readFile(new URL('../../db/schema.sql', import.meta.url), 'utf8');
  const datos = await readFile(new URL('../../db/seed.sql', import.meta.url), 'utf8');
  await pool.query(esquema);
  await pool.query(datos);
  servidor = app.listen(0);
  base = `http://localhost:${servidor.address().port}`;
}

export async function cerrar() {
  servidor.closeAllConnections();
  servidor.close();
  await pool.end();
}

// Llama a la API. Devuelve { status, cuerpo }.
export async function api(metodo, ruta, { cuerpo, token } = {}) {
  const respuesta = await fetch(base + ruta, {
    method: metodo,
    headers: {
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { status: respuesta.status, cuerpo: await respuesta.json().catch(() => null) };
}

// Crea un usuario nuevo y devuelve { id, token }.
export async function registrar(nombre = 'Ana') {
  const { cuerpo } = await api('POST', '/auth/register', {
    cuerpo: { nombre, email: `usuario${++contador}@prueba.co`, password: 'secreto1' },
  });
  return { id: cuerpo.usuario.id, token: cuerpo.token };
}
