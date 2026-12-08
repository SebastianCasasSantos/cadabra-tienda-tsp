// Módulo 1.5: compra por artículo desde la ficha (botones, confirmación y errores).
import { test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../src/api.js', () => ({ obtenerLibro: vi.fn() }));
import { obtenerLibro } from '../src/api.js';
import FichaLibro from '../src/components/FichaLibro.jsx';
import { fichaLibro, pedido } from './datos.js';

beforeEach(() => vi.clearAllMocks());

async function abrir(props = {}, datos = fichaLibro()) {
  obtenerLibro.mockResolvedValue(datos);
  const p = { id: datos.id, conSesion: true, onAgregar: vi.fn().mockResolvedValue(), onComprar: vi.fn(), onIniciarSesion: vi.fn(), onCerrar: vi.fn(), ...props };
  render(<FichaLibro {...p} />);
  await screen.findByRole('heading', { name: datos.titulo });
  return p;
}
const cantidad = () => screen.getByLabelText('Cantidad');
const boton = (nombre) => screen.getByRole('button', { name: nombre });

test('sin sesión invita a iniciar sesión y no ofrece comprar', async () => {
  const p = await abrir({ conSesion: false });
  expect(screen.queryByRole('button', { name: 'Comprar ahora' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Agregar al carro' })).not.toBeInTheDocument();
  await userEvent.click(boton('Inicia sesión para comprar'));
  expect(p.onIniciarSesion).toHaveBeenCalled();
});

test('con sesión ofrece agregar al carro y comprar ahora', async () => {
  await abrir();
  expect(boton('Agregar al carro')).toBeInTheDocument();
  expect(boton('Comprar ahora')).toBeInTheDocument();
});

test('un libro agotado no se puede comprar', async () => {
  await abrir({}, fichaLibro({ stock: 0 }));
  expect(screen.queryByRole('button', { name: 'Comprar ahora' })).not.toBeInTheDocument();
});

test('la cantidad no baja de 1 ni supera las existencias', async () => {
  await abrir({}, fichaLibro({ stock: 5 }));
  await userEvent.clear(cantidad());
  await userEvent.type(cantidad(), '99');
  expect(cantidad()).toHaveValue(5);
  await userEvent.clear(cantidad());
  await userEvent.type(cantidad(), '0');
  expect(cantidad()).toHaveValue(1);
});

test('comprar ahora pide confirmar mostrando el total, y cancelar no compra', async () => {
  const p = await abrir();
  await userEvent.clear(cantidad());
  await userEvent.type(cantidad(), '2');
  await userEvent.click(boton('Comprar ahora'));
  expect(screen.getByText(/¿Comprar 2 × «Cien años de soledad»/)).toHaveTextContent('370.000');
  await userEvent.click(boton('Cancelar'));
  expect(p.onComprar).not.toHaveBeenCalled();
  expect(boton('Comprar ahora')).toBeInTheDocument();
});

test('al confirmar compra, muestra el pedido y descuenta el stock en la ficha', async () => {
  const p = await abrir({ onComprar: vi.fn().mockResolvedValue(pedido({ id: 12, total: 370000, items: [{ libro_id: 1, titulo: 'Cien años de soledad', cantidad: 2, precio_unitario: 185000 }] })) });
  await userEvent.clear(cantidad());
  await userEvent.type(cantidad(), '2');
  await userEvent.click(boton('Comprar ahora'));
  await userEvent.click(boton('Confirmar compra'));
  expect(p.onComprar).toHaveBeenCalledWith(1, 2);
  expect(await screen.findByText('¡Compra realizada!')).toBeInTheDocument();
  expect(screen.getByText(/Pedido #12: 2 × Cien años de soledad/)).toBeInTheDocument();
  expect(screen.getByText(/Total pagado:.*370\.000/)).toBeInTheDocument();
  expect(screen.getByRole('dialog')).toHaveTextContent('4 disponibles');
});

test('si se compra todo el stock, la ficha pasa a agotado y quita los botones', async () => {
  await abrir({ onComprar: vi.fn().mockResolvedValue(pedido()) }, fichaLibro({ stock: 2 }));
  await userEvent.clear(cantidad());
  await userEvent.type(cantidad(), '2');
  await userEvent.click(boton('Comprar ahora'));
  await userEvent.click(boton('Confirmar compra'));
  await screen.findByText('¡Compra realizada!');
  expect(screen.getByRole('dialog')).toHaveTextContent('Agotado');
  expect(screen.queryByRole('button', { name: 'Comprar ahora' })).not.toBeInTheDocument();
});

test('si el servidor rechaza la compra muestra el motivo y permite reintentar', async () => {
  const p = await abrir({ onComprar: vi.fn().mockRejectedValue(new Error('Solo hay 1 ejemplar(es) de «Cien años de soledad»')) });
  await userEvent.click(boton('Comprar ahora'));
  await userEvent.click(boton('Confirmar compra'));
  expect(await screen.findByText(/Solo hay 1 ejemplar/)).toBeInTheDocument();
  expect(screen.queryByText('¡Compra realizada!')).not.toBeInTheDocument();
  expect(boton('Comprar ahora')).toBeEnabled();
  expect(p.onComprar).toHaveBeenCalledTimes(1);
});

test('agregar al carro envía el libro y la cantidad y lo confirma', async () => {
  const p = await abrir();
  await userEvent.clear(cantidad());
  await userEvent.type(cantidad(), '3');
  await userEvent.click(boton('Agregar al carro'));
  expect(p.onAgregar).toHaveBeenCalledWith(1, 3);
  expect(await screen.findByText('Agregado al carro (3)')).toBeInTheDocument();
});

test('si agregar al carro falla muestra el error', async () => {
  await abrir({ onAgregar: vi.fn().mockRejectedValue(new Error('Solo hay 6 ejemplar(es)')) });
  await userEvent.click(boton('Agregar al carro'));
  expect(await screen.findByText('Solo hay 6 ejemplar(es)')).toBeInTheDocument();
});
