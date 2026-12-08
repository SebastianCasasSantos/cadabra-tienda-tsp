// Módulos 1.2 (búsqueda básica) y 1.3 (búsqueda avanzada): formularios.
import { test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Buscador from '../src/components/Buscador.jsx';
import FiltrosAvanzados from '../src/components/FiltrosAvanzados.jsx';

test('1.2 buscar envía el texto sin espacios sobrantes', async () => {
  const onBuscar = vi.fn();
  render(<Buscador onBuscar={onBuscar} onLimpiar={vi.fn()} />);
  await userEvent.type(screen.getByLabelText('Buscar por título o autor'), '  borges  ');
  await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  expect(onBuscar).toHaveBeenCalledWith('borges');
});

test('1.2 Enter también ejecuta la búsqueda', async () => {
  const onBuscar = vi.fn();
  render(<Buscador onBuscar={onBuscar} onLimpiar={vi.fn()} />);
  await userEvent.type(screen.getByLabelText('Buscar por título o autor'), 'rayuela{Enter}');
  expect(onBuscar).toHaveBeenCalledWith('rayuela');
});

test('1.2 limpiar vacía el campo y avisa', async () => {
  const onLimpiar = vi.fn();
  render(<Buscador onBuscar={vi.fn()} onLimpiar={onLimpiar} />);
  const campo = screen.getByLabelText('Buscar por título o autor');
  await userEvent.type(campo, 'borges');
  await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
  expect(campo).toHaveValue('');
  expect(onLimpiar).toHaveBeenCalled();
});

test('1.2 el botón Buscar se deshabilita mientras hay una consulta en curso', () => {
  render(<Buscador onBuscar={vi.fn()} onLimpiar={vi.fn()} ocupado />);
  expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled();
});

test('1.3 ofrece las categorías recibidas', () => {
  render(<FiltrosAvanzados categorias={['Novela', 'Terror']} onFiltrar={vi.fn()} onLimpiar={vi.fn()} />);
  const opciones = screen.getAllByRole('option').map((o) => o.textContent);
  expect(opciones).toEqual(['Todas', 'Novela', 'Terror']);
});

test('1.3 aplicar filtros envía todos los valores', async () => {
  const onFiltrar = vi.fn();
  render(<FiltrosAvanzados categorias={['Novela', 'Terror']} onFiltrar={onFiltrar} onLimpiar={vi.fn()} />);
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Novela');
  await userEvent.type(screen.getByLabelText('Autor'), '  Borges ');
  await userEvent.type(screen.getByLabelText('Año desde'), '1940');
  await userEvent.type(screen.getByLabelText('Año hasta'), '1960');
  await userEvent.type(screen.getByLabelText('Precio mínimo'), '90000');
  await userEvent.type(screen.getByLabelText('Precio máximo'), '150000');
  await userEvent.click(screen.getByLabelText('Solo con existencias'));
  await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(onFiltrar).toHaveBeenCalledWith({
    categoria: 'Novela', autor: 'Borges', anio_min: '1940', anio_max: '1960',
    precio_min: '90000', precio_max: '150000', solo_disponibles: true,
  });
});

test('1.3 sin tocar nada envía los filtros vacíos', async () => {
  const onFiltrar = vi.fn();
  render(<FiltrosAvanzados categorias={[]} onFiltrar={onFiltrar} onLimpiar={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(onFiltrar).toHaveBeenCalledWith({
    categoria: '', autor: '', anio_min: '', anio_max: '', precio_min: '', precio_max: '', solo_disponibles: false,
  });
});

test('1.3 limpiar restablece los campos y avisa', async () => {
  const onLimpiar = vi.fn();
  render(<FiltrosAvanzados categorias={['Novela']} onFiltrar={vi.fn()} onLimpiar={onLimpiar} />);
  await userEvent.type(screen.getByLabelText('Autor'), 'Borges');
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Novela');
  await userEvent.click(screen.getByLabelText('Solo con existencias'));
  await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
  expect(screen.getByLabelText('Autor')).toHaveValue('');
  expect(screen.getByLabelText('Categoría')).toHaveValue('');
  expect(screen.getByLabelText('Solo con existencias')).not.toBeChecked();
  expect(onLimpiar).toHaveBeenCalled();
});
