import Portada from './Portada.jsx';
import { precio } from '../formato.js';

export default function TarjetaLibro({ libro, onAbrir }) {
  return (
    <article className="tarjeta">
      {/* Clic en la imagen: abre la ficha con la descripción del libro. */}
      <button className="imagen-boton" onClick={() => onAbrir(libro.id)} aria-label={`Ver ficha de ${libro.titulo}`}>
        <Portada libro={libro} />
      </button>
      <h3>{libro.titulo}</h3>
      <p className="autor">{libro.autor}</p>
      <p className="precio">{precio(libro.precio)}</p>
      <p className={libro.stock > 0 ? 'stock' : 'stock agotado'}>
        {libro.stock > 0 ? `${libro.stock} disponibles` : 'Agotado'}
      </p>
    </article>
  );
}
