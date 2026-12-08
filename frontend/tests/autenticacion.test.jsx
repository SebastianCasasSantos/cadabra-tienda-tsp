// Módulo 1.1: formulario de registro e inicio de sesión.
import { test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../src/api.js', () => ({ registrar: vi.fn(), iniciarSesion: vi.fn() }));
import { registrar, iniciarSesion } from '../src/api.js';
import Autenticacion from '../src/components/Autenticacion.jsx';

const sesion = { usuario: { id: 1, nombre: 'Ana', email: 'ana@correo.com' }, token: 'T' };
const props = () => ({ onEntrar: vi.fn(), onCambiarModo: vi.fn(), onCancelar: vi.fn() });
beforeEach(() => vi.clearAllMocks());

test('el registro pide nombre, correo y contraseña', () => {
  render(<Autenticacion modo="registro" {...props()} />);
  expect(screen.getByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument();
  expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
  expect(screen.getByLabelText('Correo')).toBeInTheDocument();
  expect(screen.getByLabelText(/^Contraseña/)).toBeInTheDocument();
});

test('el inicio de sesión no pide nombre', () => {
  render(<Autenticacion modo="login" {...props()} />);
  expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
});

test('registrarse envía los datos y entrega la sesión', async () => {
  registrar.mockResolvedValue(sesion);
  const p = props();
  render(<Autenticacion modo="registro" {...p} />);
  await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');
  await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com');
  await userEvent.type(screen.getByLabelText(/^Contraseña/), 'secreto1');
  await userEvent.click(screen.getByRole('button', { name: 'Registrarme' }));
  expect(registrar).toHaveBeenCalledWith({ nombre: 'Ana', email: 'ana@correo.com', password: 'secreto1' });
  expect(p.onEntrar).toHaveBeenCalledWith(sesion);
});

test('iniciar sesión envía solo correo y contraseña', async () => {
  iniciarSesion.mockResolvedValue(sesion);
  const p = props();
  render(<Autenticacion modo="login" {...p} />);
  await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com');
  await userEvent.type(screen.getByLabelText(/^Contraseña/), 'secreto1');
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(iniciarSesion).toHaveBeenCalledWith({ email: 'ana@correo.com', password: 'secreto1' });
  expect(p.onEntrar).toHaveBeenCalledWith(sesion);
});

test('muestra el error del servidor y no entrega la sesión', async () => {
  iniciarSesion.mockRejectedValue(new Error('Correo o contraseña incorrectos'));
  const p = props();
  render(<Autenticacion modo="login" {...p} />);
  await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com');
  await userEvent.type(screen.getByLabelText(/^Contraseña/), 'mala');
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos');
  expect(p.onEntrar).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
});

test('el correo repetido en el registro se muestra como error', async () => {
  registrar.mockRejectedValue(new Error('Ese correo ya está registrado'));
  render(<Autenticacion modo="registro" {...props()} />);
  await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');
  await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com');
  await userEvent.type(screen.getByLabelText(/^Contraseña/), 'secreto1');
  await userEvent.click(screen.getByRole('button', { name: 'Registrarme' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese correo ya está registrado');
});

test('permite cambiar de modo y cancelar', async () => {
  const p = props();
  render(<Autenticacion modo="login" {...p} />);
  await userEvent.click(screen.getByRole('button', { name: /¿No tienes cuenta\?/ }));
  expect(p.onCambiarModo).toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(p.onCancelar).toHaveBeenCalled();
});
