import { useState } from 'react';
import { registrar, iniciarSesion } from '../api.js';

// Formulario de registro (modo="registro") o de inicio de sesión (modo="login").
export default function Autenticacion({ modo, onEntrar, onCambiarModo, onCancelar }) {
  const esRegistro = modo === 'registro';
  const [datos, setDatos] = useState({ nombre: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const sesion = esRegistro ? await registrar(datos) : await iniciarSesion({ email: datos.email, password: datos.password });
      onEntrar(sesion);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <form className="autenticacion" onSubmit={enviar}>
      <h2>{esRegistro ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
      {esRegistro && (
        <label>Nombre
          <input value={datos.nombre} onChange={cambiar('nombre')} autoComplete="name" required />
        </label>
      )}
      <label>Correo
        <input type="email" value={datos.email} onChange={cambiar('email')} autoComplete="email" required />
      </label>
      <label>Contraseña
        <input type="password" value={datos.password} onChange={cambiar('password')} minLength={esRegistro ? 6 : undefined}
          autoComplete={esRegistro ? 'new-password' : 'current-password'} required />
        {esRegistro && <small>Mínimo 6 caracteres</small>}
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="acciones">
        <button type="submit" disabled={enviando}>{esRegistro ? 'Registrarme' : 'Entrar'}</button>
        <button type="button" className="secundario" onClick={onCancelar}>Cancelar</button>
      </div>
      <button type="button" className="enlace" onClick={onCambiarModo}>
        {esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
      </button>
    </form>
  );
}
