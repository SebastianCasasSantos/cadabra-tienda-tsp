// Módulo 1.6: pantalla del carro (y la compra del carro completo del módulo 1.5).
import { test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Carro from '../src/components/Carro.jsx';
import { carro, linea, pedido } from './datos.js';

const props = (extra = {}) => ({
  carro: carro(), onQuitar: vi.fn().mockResolvedValue(), onComprarTodo: vi.fn(), onSeguirComprando: vi.fn(), ...extra,
});

test('muestra cada libro con su cantidad, precio y subtotal', () => {
  render(<Carro {...props({ carro: carro([linea(), linea({ libro_id: 18, titulo: 'El principito', cantidad: 1, precio: 85000, subtotal: 85000 })]) })} />);
  expect(screen.getByText('Pedro Páramo', { selector: '.detalle strong' })).toBeInTheDocument();
  expect(screen.getByText(/2 ×.*98\.000/)).toBeInTheDocument();
  expect(screen.getByText('El principito', { selector: '.detalle strong' })).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Quitar' })).toHaveLength(2);
});

test('muestra la cantidad de artículos y el total a pagar', () => {
  render(<Carro {...props({ carro: carro([linea(), linea({ libro_id: 18, titulo: 'El principito', cantidad: 1, precio: 85000, subtotal: 85000 })]) })} />);
  expect(screen.getByText('3 artículo(s)')).toBeInTheDocument();
  expect(screen.getByText(/Total:.*281\.000/)).toBeInTheDocument();
});

test('un carro vacío lo indica y ofrece volver al catálogo', async () => {
  const p = props({ carro: carro([]) });
  render(<Carro {...p} />);
  expect(screen.getByText('Tu carro está vacío.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Comprar todo' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Ver el catálogo' }));
  expect(p.onSeguirComprando).toHaveBeenCalled();
});

test('mientras el carro carga muestra un aviso', () => {
  render(<Carro {...props({ carro: null })} />);
  expect(screen.getByText('Cargando carro…')).toBeInTheDocument();
});

test('quitar un libro avisa con su id', async () => {
  const p = props();
  render(<Carro {...p} />);
  await userEvent.click(screen.getByRole('button', { name: 'Quitar' }));
  expect(p.onQuitar).toHaveBeenCalledWith(4);
});

test('si quitar falla muestra el error', async () => {
  render(<Carro {...props({ onQuitar: vi.fn().mockRejectedValue(new Error('Ese libro no está en tu carro')) })} />);
  await userEvent.click(screen.getByRole('button', { name: 'Quitar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese libro no está en tu carro');
});

test('comprar todo pide confirmar con la cantidad y el total; cancelar no compra', async () => {
  const p = props();
  render(<Carro {...p} />);
  await userEvent.click(screen.getByRole('button', { name: 'Comprar todo' }));
  expect(screen.getByText(/¿Comprar 2 artículo\(s\)/)).toHaveTextContent('196.000');
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(p.onComprarTodo).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Comprar todo' })).toBeInTheDocument();
});

test('al confirmar muestra el pedido con sus líneas y el total pagado', async () => {
  const p = props({ onComprarTodo: vi.fn().mockResolvedValue(pedido({ id: 21, total: 281000, items: [
    { libro_id: 4, titulo: 'Pedro Páramo', cantidad: 2, precio_unitario: 98000 },
    { libro_id: 18, titulo: 'El principito', cantidad: 1, precio_unitario: 85000 },
  ] })) });
  render(<Carro {...p} />);
  await userEvent.click(screen.getByRole('button', { name: 'Comprar todo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }));
  expect(p.onComprarTodo).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('¡Compra realizada! Pedido #21')).toBeInTheDocument();
  expect(screen.getByText(/2 × Pedro Páramo.*196\.000/)).toBeInTheDocument();
  expect(screen.getByText(/1 × El principito.*85\.000/)).toBeInTheDocument();
  expect(screen.getByText(/Total pagado:.*281\.000/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Seguir comprando' }));
  expect(p.onSeguirComprando).toHaveBeenCalled();
});

test('si la compra del carro falla muestra el motivo y conserva el carro', async () => {
  render(<Carro {...props({ onComprarTodo: vi.fn().mockRejectedValue(new Error('Solo hay 1 ejemplar(es) de «Pedro Páramo»')) })} />);
  await userEvent.click(screen.getByRole('button', { name: 'Comprar todo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Solo hay 1 ejemplar');
  expect(screen.getByText('Pedro Páramo', { selector: '.detalle strong' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Comprar todo' })).toBeEnabled();
});
