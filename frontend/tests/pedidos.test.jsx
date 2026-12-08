// Módulo 1.7: historial de pedidos.
import { test, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Pedidos from '../src/components/Pedidos.jsx';
import { pedido } from './datos.js';

test('mientras carga muestra un aviso', () => {
  render(<Pedidos cargar={() => new Promise(() => {})} onVerCatalogo={vi.fn()} />);
  expect(screen.getByText('Cargando…')).toBeInTheDocument();
});

test('lista los pedidos con número, ítems y total, en el orden recibido', async () => {
  const datos = [
    pedido({ id: 9, total: 575000, items: [
      { libro_id: 8, titulo: 'Don Quijote de la Mancha', cantidad: 1, precio_unitario: 320000 },
      { libro_id: 18, titulo: 'El principito', cantidad: 3, precio_unitario: 85000 },
    ] }),
    pedido({ id: 4 }),
  ];
  render(<Pedidos cargar={() => Promise.resolve(datos)} onVerCatalogo={vi.fn()} />);
  await screen.findByText('Pedido #9');
  const tarjetas = document.querySelectorAll('.lista-pedidos > li');
  expect(tarjetas).toHaveLength(2);
  const [reciente, antiguo] = tarjetas;
  expect(within(reciente).getByText('Pedido #9')).toBeInTheDocument();
  expect(within(reciente).getByText(/1 × Don Quijote de la Mancha/)).toBeInTheDocument();
  expect(within(reciente).getByText(/3 × El principito/)).toBeInTheDocument();
  expect(within(reciente).getByText(/255\.000/)).toBeInTheDocument();
  expect(reciente.querySelector('.total-pedido')).toHaveTextContent(/Total:.*575\.000/);
  expect(within(antiguo).getByText('Pedido #4')).toBeInTheDocument();
  expect(antiguo.querySelector('.total-pedido')).toHaveTextContent(/Total:.*196\.000/);
});

test('cada pedido muestra su fecha', async () => {
  render(<Pedidos cargar={() => Promise.resolve([pedido()])} onVerCatalogo={vi.fn()} />);
  await screen.findByText('Pedido #7');
  expect(document.querySelector('.cabecera-pedido')).toHaveTextContent(/2026/);
});

test('sin pedidos lo indica y ofrece ir al catálogo', async () => {
  const onVerCatalogo = vi.fn();
  render(<Pedidos cargar={() => Promise.resolve([])} onVerCatalogo={onVerCatalogo} />);
  expect(await screen.findByText('Todavía no has hecho ningún pedido.')).toBeInTheDocument();
  screen.getByRole('button', { name: 'Ver el catálogo' }).click();
  expect(onVerCatalogo).toHaveBeenCalled();
});

test('si la consulta falla muestra el error', async () => {
  render(<Pedidos cargar={() => Promise.reject(new Error('Error al consultar los pedidos'))} onVerCatalogo={vi.fn()} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Error al consultar los pedidos');
});
