// Módulo 1.4: tarjeta del catálogo, portada y ficha del libro.
import { test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../src/api.js', () => ({ obtenerLibro: vi.fn() }));
import { obtenerLibro } from '../src/api.js';
import TarjetaLibro from '../src/components/TarjetaLibro.jsx';
import Portada from '../src/components/Portada.jsx';
import FichaLibro from '../src/components/FichaLibro.jsx';
import { libro, fichaLibro } from './datos.js';

beforeEach(() => vi.clearAllMocks());

const ficha = async (props = {}, datos = fichaLibro()) => {
  obtenerLibro.mockResolvedValue(datos);
  const p = { id: datos.id, conSesion: false, onAgregar: vi.fn(), onComprar: vi.fn(), onIniciarSesion: vi.fn(), onCerrar: vi.fn(), ...props };
  render(<FichaLibro {...p} />);
  await screen.findByRole('heading', { name: datos.titulo });
  return p;
};

test('la tarjeta muestra título, autor, precio y existencias', () => {
  render(<TarjetaLibro libro={libro()} onAbrir={vi.fn()} />);
  expect(screen.getByRole('heading', { name: 'Cien años de soledad' })).toBeInTheDocument();
  expect(screen.getByText('Gabriel García Márquez', { selector: 'p' })).toBeInTheDocument();
  expect(screen.getByText(/185\.000/)).toBeInTheDocument();
  expect(screen.getByText('6 disponibles')).toBeInTheDocument();
});

test('la tarjeta marca como agotado un libro sin existencias', () => {
  render(<TarjetaLibro libro={libro({ stock: 0 })} onAbrir={vi.fn()} />);
  expect(screen.getByText('Agotado')).toBeInTheDocument();
});

test('hacer clic en la imagen abre la ficha de ese libro', async () => {
  const onAbrir = vi.fn();
  render(<TarjetaLibro libro={libro({ id: 9 })} onAbrir={onAbrir} />);
  await userEvent.click(screen.getByRole('button', { name: 'Ver ficha de Cien años de soledad' }));
  expect(onAbrir).toHaveBeenCalledWith(9);
});

test('sin imagen dibuja una portada con el título y el autor', () => {
  render(<Portada libro={libro()} />);
  const portada = screen.getByRole('img', { name: 'Portada de Cien años de soledad' });
  expect(portada).toHaveTextContent('Cien años de soledad');
  expect(portada).toHaveTextContent('Gabriel García Márquez');
});

test('con imagen la muestra', () => {
  render(<Portada libro={libro({ imagen: '/portadas/1.jpg' })} />);
  expect(screen.getByRole('img', { name: 'Portada de Cien años de soledad' })).toHaveAttribute('src', '/portadas/1.jpg');
});

test('si la imagen no carga vuelve a la portada dibujada', () => {
  render(<Portada libro={libro({ imagen: '/portadas/no-existe.jpg' })} />);
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByRole('img')).not.toHaveAttribute('src');
  expect(screen.getByRole('img')).toHaveTextContent('Gabriel García Márquez');
});

test('la ficha muestra la descripción ampliada y las características', async () => {
  await ficha();
  expect(screen.getByText(/narra la historia de la familia Buendía/)).toBeInTheDocument();
  expect(obtenerLibro).toHaveBeenCalledWith(1);
  const detalle = screen.getByRole('dialog');
  expect(detalle).toHaveTextContent('Novela');
  expect(detalle).toHaveTextContent('1967');
  expect(detalle).toHaveTextContent('185.000');
  expect(detalle).toHaveTextContent('6 disponibles');
});

test('si no hay descripción ampliada usa la corta', async () => {
  await ficha({}, fichaLibro({ descripcion_larga: '' }));
  expect(screen.getByText('La saga de los Buendía en Macondo.')).toBeInTheDocument();
});

test('la ficha informa cuando el libro está agotado', async () => {
  await ficha({ conSesion: true }, fichaLibro({ stock: 0 }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Agotado');
});

test('la ficha muestra el error si el libro no existe', async () => {
  obtenerLibro.mockRejectedValue(new Error('Libro no encontrado'));
  render(<FichaLibro id={99} conSesion={false} onCerrar={vi.fn()} />);
  expect(await screen.findByText('Libro no encontrado')).toBeInTheDocument();
});

test('la ficha se cierra con la X, con Escape y al hacer clic fuera', async () => {
  const p = await ficha();
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('dialog').parentElement);
  expect(p.onCerrar).toHaveBeenCalledTimes(3);
});
