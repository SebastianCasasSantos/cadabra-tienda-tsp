import { useState } from 'react';
import Portada from './Portada.jsx';
import { precio } from '../formato.js';

// Pantalla del carro: libros, cantidades, subtotales y total a pagar.
export default function Carro({ carro, onQuitar, onSeguirComprando }) {
  const [error, setError] = useState('');

  async function quitar(libroId) {
    setError('');
    try { await onQuitar(libroId); } catch (e) { setError(e.message); }
  }

  if (!carro) return <p>Cargando carro…</p>;

  return (
    <section className="carro">
      <h2>Tu carro</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {carro.items.length === 0 ? (
        <>
          <p>Tu carro está vacío.</p>
          <button onClick={onSeguirComprando}>Ver el catálogo</button>
        </>
      ) : (
        <>
          <ul className="lista-carro">
            {carro.items.map((i) => (
              <li key={i.libro_id}>
                <div className="mini"><Portada libro={{ id: i.libro_id, titulo: i.titulo, autor: i.autor, imagen: i.imagen }} /></div>
                <div className="detalle">
                  <strong>{i.titulo}</strong>
                  <span className="autor">{i.autor}</span>
                  <span>{i.cantidad} × {precio(i.precio)}</span>
                </div>
                <div className="subtotal">{precio(i.subtotal)}</div>
                <button className="secundario" onClick={() => quitar(i.libro_id)}>Quitar</button>
              </li>
            ))}
          </ul>
          <p className="resumen">
            <span>{carro.cantidad_articulos} artículo(s)</span>
            <strong>Total: {precio(carro.total)}</strong>
          </p>
          <button className="secundario" onClick={onSeguirComprando}>Seguir comprando</button>
        </>
      )}
    </section>
  );
}
