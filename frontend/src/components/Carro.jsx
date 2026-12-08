import { useState } from 'react';
import Portada from './Portada.jsx';
import { precio } from '../formato.js';

// Pantalla del carro: libros, cantidades, subtotales y total a pagar. Permite comprarlo todo.
export default function Carro({ carro, onQuitar, onComprarTodo, onSeguirComprando }) {
  const [error, setError] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [pedido, setPedido] = useState(null); // pedido recién realizado

  async function quitar(libroId) {
    setError('');
    try { await onQuitar(libroId); } catch (e) { setError(e.message); }
  }

  async function comprarTodo() {
    setOcupado(true);
    setError('');
    try {
      const nuevo = await onComprarTodo();
      if (nuevo) setPedido(nuevo);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
      setConfirmando(false);
    }
  }

  if (pedido) {
    return (
      <section className="carro">
        <div className="pedido-ok" role="status">
          <strong>¡Compra realizada! Pedido #{pedido.id}</strong>
          {pedido.items.map((i) => <span key={i.libro_id}>{i.cantidad} × {i.titulo} — {precio(i.cantidad * i.precio_unitario)}</span>)}
          <strong>Total pagado: {precio(pedido.total)}</strong>
        </div>
        <button onClick={onSeguirComprando}>Seguir comprando</button>
      </section>
    );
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
                <button className="secundario" onClick={() => quitar(i.libro_id)} disabled={ocupado}>Quitar</button>
              </li>
            ))}
          </ul>
          <p className="resumen">
            <span>{carro.cantidad_articulos} artículo(s)</span>
            <strong>Total: {precio(carro.total)}</strong>
          </p>
          {confirmando ? (
            <div className="confirmar">
              <p>¿Comprar {carro.cantidad_articulos} artículo(s) por <strong>{precio(carro.total)}</strong>?</p>
              <div className="agregar">
                <button onClick={comprarTodo} disabled={ocupado}>Confirmar compra</button>
                <button className="secundario" onClick={() => setConfirmando(false)} disabled={ocupado}>Cancelar</button>
              </div>
            </div>
          ) : (
            <div className="agregar">
              <button onClick={() => { setError(''); setConfirmando(true); }}>Comprar todo</button>
              <button className="secundario" onClick={onSeguirComprando}>Seguir comprando</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
