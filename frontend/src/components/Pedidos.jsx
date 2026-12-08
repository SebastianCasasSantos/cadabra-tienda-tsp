import { useEffect, useState } from 'react';
import { precio } from '../formato.js';

const fecha = (iso) => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

// Historial de pedidos del usuario (más reciente primero).
export default function Pedidos({ cargar, onVerCatalogo }) {
  const [pedidos, setPedidos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    cargar().then((datos) => activo && datos && setPedidos(datos)).catch((e) => activo && setError(e.message));
    return () => { activo = false; };
  }, []);

  return (
    <section className="carro">
      <h2>Mis pedidos</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {!pedidos && !error && <p>Cargando…</p>}
      {pedidos && pedidos.length === 0 && (
        <>
          <p>Todavía no has hecho ningún pedido.</p>
          <button onClick={onVerCatalogo}>Ver el catálogo</button>
        </>
      )}
      {pedidos && pedidos.length > 0 && (
        <ul className="lista-pedidos">
          {pedidos.map((p) => (
            <li key={p.id}>
              <div className="cabecera-pedido">
                <strong>Pedido #{p.id}</strong>
                <span>{fecha(p.creado_en)}</span>
              </div>
              <ul>
                {p.items.map((i) => (
                  <li key={i.libro_id}>
                    <span>{i.cantidad} × {i.titulo}</span>
                    <span>{precio(i.cantidad * i.precio_unitario)}</span>
                  </li>
                ))}
              </ul>
              <p className="total-pedido">Total: <strong>{precio(p.total)}</strong></p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
