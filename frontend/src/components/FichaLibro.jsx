import { useEffect, useState } from 'react';
import { obtenerLibro } from '../api.js';
import { precio } from '../formato.js';
import Portada from './Portada.jsx';

// Ficha del libro (ventana modal): carga el detalle con GET /libros/:id.
export default function FichaLibro({ id, conSesion, onAgregar, onIniciarSesion, onCerrar }) {
  const [libro, setLibro] = useState(null);
  const [error, setError] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [mensaje, setMensaje] = useState(null); // { texto, error }
  const [agregando, setAgregando] = useState(false);

  async function agregar() {
    setAgregando(true);
    setMensaje(null);
    try {
      await onAgregar(libro.id, cantidad);
      setMensaje({ texto: `Agregado al carro (${cantidad})` });
    } catch (e) {
      setMensaje({ texto: e.message, error: true });
    } finally {
      setAgregando(false);
    }
  }

  useEffect(() => {
    let activo = true;
    obtenerLibro(id).then((l) => activo && setLibro(l)).catch((e) => activo && setError(e.message));
    return () => { activo = false; };
  }, [id]);

  useEffect(() => {
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="fondo-modal" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        {error && <p className="error">{error}</p>}
        {!libro && !error && <p>Cargando…</p>}
        {libro && (
          <div className="ficha">
            <Portada libro={libro} />
            <div>
              <h2>{libro.titulo}</h2>
              <p className="autor">{libro.autor}</p>
              <p>{libro.descripcion}</p>
              <dl>
                <dt>Categoría</dt><dd>{libro.categoria}</dd>
                <dt>Año</dt><dd>{libro.anio}</dd>
                <dt>Precio</dt><dd>{precio(libro.precio)}</dd>
                <dt>Existencias</dt><dd>{libro.stock > 0 ? `${libro.stock} disponibles` : 'Agotado'}</dd>
              </dl>
              {libro.stock > 0 && (
                conSesion ? (
                  <div className="agregar">
                    <input type="number" min="1" max={libro.stock} value={cantidad} aria-label="Cantidad"
                      onChange={(e) => setCantidad(Math.max(1, Math.floor(Number(e.target.value)) || 1))} />
                    <button onClick={agregar} disabled={agregando}>Agregar al carro</button>
                  </div>
                ) : (
                  <button onClick={onIniciarSesion}>Inicia sesión para comprar</button>
                )
              )}
              {mensaje && <p className={mensaje.error ? 'error' : 'exito'} role="status">{mensaje.texto}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
