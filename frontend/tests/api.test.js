// Llamadas al backend (src/api.js) y almacenamiento de la sesión (src/sesion.js).
import { test, expect, vi, beforeEach } from 'vitest';
import * as api from '../src/api.js';
import { leerSesion, guardarSesion, borrarSesion } from '../src/sesion.js';

const respuesta = (cuerpo, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(cuerpo) });
let fetchSimulado;

beforeEach(() => {
  fetchSimulado = vi.fn(() => respuesta([]));
  vi.stubGlobal('fetch', fetchSimulado);
});

test('listarLibros pide GET /api/libros', async () => {
  await api.listarLibros();
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/libros');
});

test('buscarLibros codifica el texto de la búsqueda', async () => {
  await api.buscarLibros('año & más');
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/libros?q=a%C3%B1o%20%26%20m%C3%A1s');
});

test('filtrarLibros envía solo los filtros con valor', async () => {
  await api.filtrarLibros({ categoria: 'Novela', autor: '', anio_min: '1960', precio_max: '', solo_disponibles: false });
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/libros/filtro?categoria=Novela&anio_min=1960');
});

test('filtrarLibros envía solo_disponibles cuando está marcado', async () => {
  await api.filtrarLibros({ solo_disponibles: true });
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/libros/filtro?solo_disponibles=true');
});

test('obtenerLibro pide la ficha por id', async () => {
  await api.obtenerLibro(5);
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/libros/5');
});

test('registrar e iniciarSesion envían JSON por POST', async () => {
  await api.registrar({ nombre: 'Ana', email: 'a@b.co', password: 'secreto1' });
  let [ruta, opciones] = fetchSimulado.mock.calls[0];
  expect(ruta).toBe('/api/auth/register');
  expect(opciones.method).toBe('POST');
  expect(opciones.headers['Content-Type']).toBe('application/json');
  expect(JSON.parse(opciones.body)).toEqual({ nombre: 'Ana', email: 'a@b.co', password: 'secreto1' });

  await api.iniciarSesion({ email: 'a@b.co', password: 'secreto1' });
  [ruta, opciones] = fetchSimulado.mock.calls[1];
  expect(ruta).toBe('/api/auth/login');
  expect(JSON.parse(opciones.body)).toEqual({ email: 'a@b.co', password: 'secreto1' });
});

test('las rutas del carro y los pedidos envían el token', async () => {
  await api.obtenerCarro('TOKEN');
  await api.obtenerPedidos('TOKEN');
  await api.quitarDelCarro('TOKEN', 4);
  for (const [, opciones] of fetchSimulado.mock.calls) {
    expect(opciones.headers.Authorization).toBe('Bearer TOKEN');
  }
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/carrito');
  expect(fetchSimulado.mock.calls[1][0]).toBe('/api/pedidos/usuario');
  expect(fetchSimulado.mock.calls[2][0]).toBe('/api/carrito/4');
  expect(fetchSimulado.mock.calls[2][1].method).toBe('DELETE');
});

test('agregarAlCarro y comprarLibro envían el libro y la cantidad', async () => {
  await api.agregarAlCarro('T', 4, 2);
  await api.comprarLibro('T', 4, 3);
  expect(fetchSimulado.mock.calls[0][0]).toBe('/api/carrito');
  expect(JSON.parse(fetchSimulado.mock.calls[0][1].body)).toEqual({ libro_id: 4, cantidad: 2 });
  expect(fetchSimulado.mock.calls[1][0]).toBe('/api/pedidos');
  expect(JSON.parse(fetchSimulado.mock.calls[1][1].body)).toEqual({ libro_id: 4, cantidad: 3 });
});

test('comprarCarro hace POST /api/pedidos sin cuerpo', async () => {
  await api.comprarCarro('T');
  const [ruta, opciones] = fetchSimulado.mock.calls[0];
  expect(ruta).toBe('/api/pedidos');
  expect(opciones.method).toBe('POST');
  expect(opciones.body).toBeUndefined();
});

test('un error del servidor lanza su mensaje y conserva el código HTTP', async () => {
  fetchSimulado.mockReturnValue(respuesta({ error: 'Solo hay 2 ejemplar(es)' }, 409));
  await expect(api.comprarLibro('T', 1, 9)).rejects.toMatchObject({ message: 'Solo hay 2 ejemplar(es)', status: 409 });
});

test('si el error no trae mensaje usa uno genérico', async () => {
  fetchSimulado.mockReturnValue(Promise.resolve({ ok: false, status: 500, json: () => Promise.reject(new Error('no es json')) }));
  await expect(api.listarLibros()).rejects.toMatchObject({ message: 'Error 500', status: 500 });
});

test('la sesión se guarda, se lee y se borra', () => {
  expect(leerSesion()).toBeNull();
  guardarSesion({ usuario: { nombre: 'Ana' }, token: 'T' });
  expect(leerSesion()).toEqual({ usuario: { nombre: 'Ana' }, token: 'T' });
  borrarSesion();
  expect(leerSesion()).toBeNull();
});

test('una sesión guardada dañada se ignora', () => {
  localStorage.setItem('cadabra.sesion', '{no es json');
  expect(leerSesion()).toBeNull();
});
