import { useEffect, useState } from 'react';
import { obtenerLibro } from '../api.js';
import { precio } from '../formato.js';
import Portada from './Portada.jsx';

// Ficha del libro (ventana modal): carga el detalle con GET /libros/:id.
// Con sesión permite agregar al carro o comprar ese libro directamente (con confirmación).
export default function FichaLibro({ id, conSesion, onAgregar, onComprar, onIniciarSesion, onCerrar }) {
  const [libro, setLibro] = useState(null);
  const [error, setError] = useState('');
  const [cantidadTexto, setCantidadTexto] = useState('1'); // texto del campo (puede estar vacío mientras se escribe)
  const [mensaje, setMensaje] = useState(null);     // { texto, error }
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [pedido, setPedido] = useState(null);       // último pedido realizado desde esta ficha

  // Cantidad efectiva: entero entre 1 y las existencias (un campo vacío cuenta como 1).
  const cantidad = Math.min(libro?.stock ?? 1, Math.max(1, parseInt(cantidadTexto, 10) || 1));

  function cambiarCantidad(e) {
    const texto = e.target.value;
    if (texto === '') return setCantidadTexto('');
    setCantidadTexto(String(Math.min(libro.stock, Math.max(1, Math.floor(Number(texto)) || 1))));
  }

  // Ejecuta una acción mostrando el error del servidor si falla.
  async function ejecutar(accion) {
    setOcupado(true);
    setMensaje(null);
    try {
      await accion();
    } catch (e) {
      setMensaje({ texto: e.message, error: true });
      setConfirmando(false);
    } finally {
      setOcupado(false);
    }
  }

  const agregar = () => ejecutar(async () => {
    await onAgregar(libro.id, cantidad);
    setMensaje({ texto: `Agregado al carro (${cantidad})` });
  });

  const comprar = () => ejecutar(async () => {
    const nuevo = await onComprar(libro.id, cantidad);
    if (!nuevo) return; // sesión vencida: App ya cerró la ficha
    const stock = libro.stock - cantidad;
    setLibro({ ...libro, stock });
    setCantidadTexto('1');
    setPedido(nuevo);
    setConfirmando(false);
  });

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
              <p className="descripcion-larga">{libro.descripcion_larga || libro.descripcion}</p>
              <dl>
                <dt>Categoría</dt><dd>{libro.categoria}</dd>
                <dt>Año</dt><dd>{libro.anio}</dd>
                <dt>Precio</dt><dd>{precio(libro.precio)}</dd>
                <dt>Existencias</dt><dd>{libro.stock > 0 ? `${libro.stock} disponibles` : 'Agotado'}</dd>
              </dl>

              {pedido && (
                <div className="pedido-ok" role="status">
                  <strong>¡Compra realizada!</strong>
                  <span>Pedido #{pedido.id}: {pedido.items[0].cantidad} × {pedido.items[0].titulo}</span>
                  <span>Total pagado: {precio(pedido.total)}</span>
                </div>
              )}

              {libro.stock > 0 && (
                conSesion ? (
                  confirmando ? (
                    <div className="confirmar">
                      <p>¿Comprar {cantidad} × «{libro.titulo}» por <strong>{precio(libro.precio * cantidad)}</strong>?</p>
                      <div className="agregar">
                        <button onClick={comprar} disabled={ocupado}>Confirmar compra</button>
                        <button className="secundario" onClick={() => setConfirmando(false)} disabled={ocupado}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <div className="agregar">
                      <input type="number" min="1" max={libro.stock} value={cantidadTexto} aria-label="Cantidad"
                        onChange={cambiarCantidad} onBlur={() => setCantidadTexto(String(cantidad))} />
                      <button className="secundario" onClick={agregar} disabled={ocupado}>Agregar al carro</button>
                      <button onClick={() => { setMensaje(null); setConfirmando(true); }} disabled={ocupado}>Comprar ahora</button>
                    </div>
                  )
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
