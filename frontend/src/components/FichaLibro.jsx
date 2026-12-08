import { useEffect, useState } from 'react';
import { obtenerLibro } from '../api.js';
import { precio } from '../formato.js';
import Portada from './Portada.jsx';

// Ficha del libro (ventana modal): carga el detalle con GET /libros/:id.
export default function FichaLibro({ id, onCerrar }) {
  const [libro, setLibro] = useState(null);
  const [error, setError] = useState('');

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
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
