// Pantalla completa (App): une los módulos con la API simulada.
import { test, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../src/api.js', () => ({
  listarLibros: vi.fn(), buscarLibros: vi.fn(), filtrarLibros: vi.fn(), obtenerLibro: vi.fn(),
  registrar: vi.fn(), iniciarSesion: vi.fn(),
  obtenerCarro: vi.fn(), agregarAlCarro: vi.fn(), quitarDelCarro: vi.fn(),
  comprarLibro: vi.fn(), comprarCarro: vi.fn(), obtenerPedidos: vi.fn(),
}));
import * as api from '../src/api.js';
import { guardarSesion } from '../src/sesion.js';
import App from '../src/App.jsx';
import { libro, fichaLibro, carro, linea, pedido } from './datos.js';

const catalogo = [
  libro({ id: 1, titulo: 'Cien años de soledad', categoria: 'Novela', stock: 6 }),
  libro({ id: 2, titulo: 'Drácula', autor: 'Bram Stoker', categoria: 'Terror', precio: 125000, stock: 4 }),
  libro({ id: 3, titulo: '1984', autor: 'George Orwell', categoria: 'Ciencia ficción', precio: 115000, stock: 9 }),
];
const sesion = { usuario: { id: 1, nombre: 'Ana', email: 'ana@correo.com' }, token: 'T' };
const entrarConSesion = () => guardarSesion(sesion);
const encabezado = () => screen.getByRole('banner');
const tarjetas = () => document.querySelectorAll('.tarjeta');

beforeEach(() => {
  vi.clearAllMocks();
  api.listarLibros.mockResolvedValue(catalogo);
  api.obtenerCarro.mockResolvedValue(carro([]));
  api.obtenerLibro.mockImplementation((id) => Promise.resolve(fichaLibro(catalogo.find((l) => l.id === id))));
});

test('carga y muestra el catálogo', async () => {
  render(<App />);
  expect(await screen.findByText('3 libro(s)')).toBeInTheDocument();
  expect(tarjetas()).toHaveLength(3);
  expect(api.listarLibros).toHaveBeenCalledTimes(1);
});

test('un visitante ve los botones de registro e inicio de sesión, no el carro', async () => {
  render(<App />);
  await screen.findByText('3 libro(s)');
  expect(within(encabezado()).getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  expect(within(encabezado()).getByRole('button', { name: 'Registrarse' })).toBeInTheDocument();
  expect(within(encabezado()).queryByRole('button', { name: /Carro/ })).not.toBeInTheDocument();
  expect(api.obtenerCarro).not.toHaveBeenCalled();
});

test('1.2 la búsqueda básica reemplaza los resultados', async () => {
  api.buscarLibros.mockResolvedValue([catalogo[1]]);
  render(<App />);
  await screen.findByText('3 libro(s)');
  await userEvent.type(screen.getByLabelText('Buscar por título o autor'), 'stoker');
  await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  expect(api.buscarLibros).toHaveBeenCalledWith('stoker');
  expect(await screen.findByText('1 libro(s)')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Drácula' })).toBeInTheDocument();
});

test('1.2 una búsqueda sin resultados lo informa y «Limpiar» recupera el catálogo', async () => {
  api.buscarLibros.mockResolvedValue([]);
  render(<App />);
  await screen.findByText('3 libro(s)');
  await userEvent.type(screen.getByLabelText('Buscar por título o autor'), 'zzzz');
  await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  expect(await screen.findByText('No se encontraron libros con esa búsqueda.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
  expect(await screen.findByText('3 libro(s)')).toBeInTheDocument();
});

test('1.3 la búsqueda avanzada usa las categorías del catálogo y envía los filtros', async () => {
  api.filtrarLibros.mockResolvedValue([catalogo[2]]);
  render(<App />);
  await screen.findByText('3 libro(s)');
  await userEvent.click(screen.getByRole('button', { name: 'Búsqueda avanzada' }));
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Todas', 'Ciencia ficción', 'Novela', 'Terror']);
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Ciencia ficción');
  await userEvent.type(screen.getByLabelText('Precio máximo'), '120000');
  await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(api.filtrarLibros).toHaveBeenCalledWith(expect.objectContaining({ categoria: 'Ciencia ficción', precio_max: '120000' }));
  expect(await screen.findByText('1 libro(s)')).toBeInTheDocument();
});

test('si la API falla muestra el error en lugar del catálogo', async () => {
  api.listarLibros.mockRejectedValue(new Error('Error 500'));
  render(<App />);
  expect(await screen.findByText(/No se pudo cargar el catálogo: Error 500/)).toBeInTheDocument();
  expect(tarjetas()).toHaveLength(0);
});

test('1.1 registrarse deja la sesión iniciada y guardada', async () => {
  api.registrar.mockResolvedValue(sesion);
  render(<App />);
  await screen.findByText('3 libro(s)');
  await userEvent.click(within(encabezado()).getByRole('button', { name: 'Registrarse' }));
  await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');
  await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com');
  await userEvent.type(screen.getByLabelText(/^Contraseña/), 'secreto1');
  await userEvent.click(screen.getByRole('button', { name: 'Registrarme' }));
  expect(await within(encabezado()).findByText('Hola, Ana')).toBeInTheDocument();
  expect(within(encabezado()).getByRole('button', { name: 'Carro (0)' })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('cadabra.sesion')).token).toBe('T');
  expect(api.obtenerCarro).toHaveBeenCalledWith('T');
  expect(await screen.findByText('3 libro(s)')).toBeInTheDocument();
});

test('1.1 iniciar sesión desde la pantalla de login', async () => {
  api.iniciarSesion.mockResolvedValue(sesion);
  render(<App />);
  await screen.findByText('3 libro(s)');
  await userEvent.click(within(encabezado()).getByRole('button', { name: 'Iniciar sesión' }));
  await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com');
  await userEvent.type(screen.getByLabelText(/^Contraseña/), 'secreto1');
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await within(encabezado()).findByText('Hola, Ana')).toBeInTheDocument();
});

test('una sesión guardada se recupera al recargar y trae el carro', async () => {
  entrarConSesion();
  api.obtenerCarro.mockResolvedValue(carro([linea()]));
  render(<App />);
  expect(await within(encabezado()).findByRole('button', { name: 'Carro (2)' })).toBeInTheDocument();
  expect(within(encabezado()).getByText('Hola, Ana')).toBeInTheDocument();
});

test('salir cierra la sesión, la borra y oculta el carro', async () => {
  entrarConSesion();
  render(<App />);
  await within(encabezado()).findByText('Hola, Ana');
  await userEvent.click(within(encabezado()).getByRole('button', { name: 'Salir' }));
  expect(within(encabezado()).getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  expect(localStorage.getItem('cadabra.sesion')).toBeNull();
});

test('si el servidor responde 401 la sesión se cierra y se lleva al login', async () => {
  entrarConSesion();
  api.obtenerCarro.mockRejectedValue(Object.assign(new Error('Tu sesión no es válida'), { status: 401 }));
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  expect(localStorage.getItem('cadabra.sesion')).toBeNull();
  expect(within(encabezado()).queryByText('Hola, Ana')).not.toBeInTheDocument();
});

test('1.6 agregar al carro desde la ficha actualiza el contador', async () => {
  entrarConSesion();
  api.agregarAlCarro.mockResolvedValue(carro([linea({ libro_id: 1, titulo: 'Cien años de soledad', cantidad: 2, precio: 185000, subtotal: 370000 })]));
  render(<App />);
  await within(encabezado()).findByRole('button', { name: 'Carro (0)' });
  await userEvent.click(await screen.findByRole('button', { name: 'Ver ficha de Cien años de soledad' }));
  await screen.findByRole('dialog');
  await userEvent.clear(screen.getByLabelText('Cantidad'));
  await userEvent.type(screen.getByLabelText('Cantidad'), '2');
  await userEvent.click(screen.getByRole('button', { name: 'Agregar al carro' }));
  expect(api.agregarAlCarro).toHaveBeenCalledWith('T', 1, 2);
  expect(await within(encabezado()).findByRole('button', { name: 'Carro (2)' })).toBeInTheDocument();
});

test('1.6 quitar un libro desde la pantalla del carro actualiza el carro', async () => {
  entrarConSesion();
  api.obtenerCarro.mockResolvedValue(carro([linea()]));
  api.quitarDelCarro.mockResolvedValue(carro([]));
  render(<App />);
  await userEvent.click(await within(encabezado()).findByRole('button', { name: 'Carro (2)' }));
  expect(await screen.findByRole('heading', { name: 'Tu carro' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Quitar' }));
  expect(api.quitarDelCarro).toHaveBeenCalledWith('T', 4);
  expect(await screen.findByText('Tu carro está vacío.')).toBeInTheDocument();
  expect(within(encabezado()).getByRole('button', { name: 'Carro (0)' })).toBeInTheDocument();
});

test('1.5 comprar desde la ficha descuenta el stock en el catálogo', async () => {
  entrarConSesion();
  api.comprarLibro.mockResolvedValue(pedido({ id: 3, total: 370000, items: [{ libro_id: 1, titulo: 'Cien años de soledad', cantidad: 2, precio_unitario: 185000 }] }));
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Ver ficha de Cien años de soledad' }));
  await screen.findByRole('dialog');
  await userEvent.clear(screen.getByLabelText('Cantidad'));
  await userEvent.type(screen.getByLabelText('Cantidad'), '2');
  await userEvent.click(screen.getByRole('button', { name: 'Comprar ahora' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }));
  expect(api.comprarLibro).toHaveBeenCalledWith('T', 1, 2);
  expect(await screen.findByText('¡Compra realizada!')).toBeInTheDocument();
  const primera = tarjetas()[0];
  expect(within(primera).getByText('4 disponibles')).toBeInTheDocument();
  expect(api.obtenerCarro).toHaveBeenCalledTimes(2); // al entrar y después de comprar
});

test('1.5 comprar todo el carro lo vacía y descuenta el stock de cada libro', async () => {
  entrarConSesion();
  api.obtenerCarro.mockResolvedValue(carro([
    linea({ libro_id: 1, titulo: 'Cien años de soledad', cantidad: 2, precio: 185000, subtotal: 370000 }),
    linea({ libro_id: 2, titulo: 'Drácula', cantidad: 1, precio: 125000, subtotal: 125000 }),
  ]));
  api.comprarCarro.mockResolvedValue(pedido({ id: 5, total: 495000, items: [
    { libro_id: 1, titulo: 'Cien años de soledad', cantidad: 2, precio_unitario: 185000 },
    { libro_id: 2, titulo: 'Drácula', cantidad: 1, precio_unitario: 125000 },
  ] }));
  render(<App />);
  await userEvent.click(await within(encabezado()).findByRole('button', { name: 'Carro (3)' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Comprar todo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }));
  expect(api.comprarCarro).toHaveBeenCalledWith('T');
  expect(await screen.findByText('¡Compra realizada! Pedido #5')).toBeInTheDocument();
  expect(within(encabezado()).getByRole('button', { name: 'Carro (0)' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Seguir comprando' }));
  await screen.findByText('3 libro(s)');
  expect(within(tarjetas()[0]).getByText('4 disponibles')).toBeInTheDocument();
  expect(within(tarjetas()[1]).getByText('3 disponibles')).toBeInTheDocument();
  expect(within(tarjetas()[2]).getByText('9 disponibles')).toBeInTheDocument();
});

test('1.7 «Mis pedidos» muestra el historial', async () => {
  entrarConSesion();
  api.obtenerPedidos.mockResolvedValue([pedido({ id: 8 }), pedido({ id: 2 })]);
  render(<App />);
  await userEvent.click(await within(encabezado()).findByRole('button', { name: 'Mis pedidos' }));
  expect(await screen.findByText('Pedido #8')).toBeInTheDocument();
  expect(screen.getByText('Pedido #2')).toBeInTheDocument();
  expect(api.obtenerPedidos).toHaveBeenCalledWith('T');
  await userEvent.click(within(encabezado()).getByRole('button', { name: 'Catálogo' }));
  expect(await screen.findByText('3 libro(s)')).toBeInTheDocument();
});
