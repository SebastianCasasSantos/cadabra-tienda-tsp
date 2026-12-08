import { useEffect, useRef, useState } from 'react';
import { listarLibros, buscarLibros, filtrarLibros, obtenerCarro, agregarAlCarro, quitarDelCarro, comprarLibro, comprarCarro, obtenerPedidos } from './api.js';
import Buscador from './components/Buscador.jsx';
import FiltrosAvanzados from './components/FiltrosAvanzados.jsx';
import TarjetaLibro from './components/TarjetaLibro.jsx';
import FichaLibro from './components/FichaLibro.jsx';
import Autenticacion from './components/Autenticacion.jsx';
import Carro from './components/Carro.jsx';
import Pedidos from './components/Pedidos.jsx';
import { leerSesion, guardarSesion, borrarSesion } from './sesion.js';

export default function App() {
  const [libros, setLibros] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [avanzada, setAvanzada] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [abierto, setAbierto] = useState(null); // id del libro cuya ficha está abierta
  const ultimaPeticion = useRef(0);
  const [sesion, setSesion] = useState(leerSesion); // { usuario, token } o null
  const [vista, setVista] = useState('catalogo');   // 'catalogo' | 'login' | 'registro' | 'carro' | 'pedidos'
  const [carro, setCarro] = useState(null);          // { items, cantidad_articulos, total } o null

  function entrar(nueva) {
    guardarSesion(nueva);
    setSesion(nueva);
    setVista('catalogo');
  }
  function salir() {
    borrarSesion();
    setSesion(null);
    setCarro(null);
    setVista('catalogo');
  }

  // Si el servidor responde 401 la sesión venció: se cierra y se pide iniciar sesión de nuevo.
  function sesionVencida(e) {
    if (e.status !== 401) return false;
    salir();
    setAbierto(null);
    setVista('login');
    return true;
  }

  // Al iniciar sesión (o recargar con sesión guardada) se trae el carro del usuario.
  useEffect(() => {
    if (!sesion) return;
    obtenerCarro(sesion.token).then(setCarro).catch(sesionVencida);
  }, [sesion]);

  // Las dos operaciones relanzan el error para que quien las llama pueda mostrarlo.
  async function agregar(libroId, cantidad) {
    try {
      setCarro(await agregarAlCarro(sesion.token, libroId, cantidad));
    } catch (e) {
      if (!sesionVencida(e)) throw e;
    }
  }
  // Compra un libro. Devuelve el pedido; también descuenta el stock en el catálogo
  // que se ve en pantalla y refresca el carro (su tope de stock puede haber cambiado).
  async function comprar(libroId, cantidad) {
    try {
      const pedido = await comprarLibro(sesion.token, libroId, cantidad);
      setLibros((actuales) => actuales.map((l) => (l.id === libroId ? { ...l, stock: l.stock - cantidad } : l)));
      obtenerCarro(sesion.token).then(setCarro).catch(() => {});
      return pedido;
    } catch (e) {
      if (!sesionVencida(e)) throw e;
    }
  }
  // Compra todo el carro: descuenta el stock de cada libro en el catálogo y vacía el carro.
  async function comprarTodo() {
    try {
      const pedido = await comprarCarro(sesion.token);
      setLibros((actuales) => actuales.map((l) => {
        const item = pedido.items.find((i) => i.libro_id === l.id);
        return item ? { ...l, stock: l.stock - item.cantidad } : l;
      }));
      setCarro({ items: [], cantidad_articulos: 0, total: 0 });
      return pedido;
    } catch (e) {
      if (!sesionVencida(e)) throw e;
    }
  }
  // Historial: se pide cada vez que se abre la pantalla, para que incluya la última compra.
  async function cargarPedidos() {
    try {
      return await obtenerPedidos(sesion.token);
    } catch (e) {
      if (!sesionVencida(e)) throw e;
    }
  }
  async function quitar(libroId) {
    try {
      setCarro(await quitarDelCarro(sesion.token, libroId));
    } catch (e) {
      if (!sesionVencida(e)) throw e;
    }
  }

  // Ejecuta una consulta e ignora la respuesta si ya se lanzó otra más reciente.
  async function consultar(peticion) {
    const numero = ++ultimaPeticion.current;
    setCargando(true);
    setError('');
    try {
      const datos = await peticion();
      if (numero === ultimaPeticion.current) setLibros(datos);
      return datos;
    } catch (e) {
      if (numero === ultimaPeticion.current) { setLibros([]); setError(e.message); }
    } finally {
      if (numero === ultimaPeticion.current) setCargando(false);
    }
  }

  // Al abrir: carga el catálogo completo y de ahí saca las categorías para el filtro.
  useEffect(() => {
    consultar(listarLibros).then((datos) => {
      if (datos) setCategorias([...new Set(datos.map((l) => l.categoria))].sort());
    });
  }, []);

  return (
    <>
      <header className="cabecera">
        <h1>Cadabra</h1>
        <p>Libros de colección</p>
        <nav className="sesion">
          {sesion ? (
            <>
              <span>Hola, {sesion.usuario.nombre}</span>
              {vista !== 'catalogo' && <button className="secundario" onClick={() => setVista('catalogo')}>Catálogo</button>}
              <button className="secundario" onClick={() => setVista('pedidos')}>Mis pedidos</button>
              <button className="secundario" onClick={() => setVista('carro')}>Carro ({carro?.cantidad_articulos ?? 0})</button>
              <button className="secundario" onClick={salir}>Salir</button>
            </>
          ) : (
            <>
              <button className="secundario" onClick={() => setVista('login')}>Iniciar sesión</button>
              <button onClick={() => setVista('registro')}>Registrarse</button>
            </>
          )}
        </nav>
      </header>

      {vista === 'pedidos' && sesion ? (
        <main>
          <Pedidos cargar={cargarPedidos} onVerCatalogo={() => setVista('catalogo')} />
        </main>
      ) : vista === 'carro' && sesion ? (
        <main>
          <Carro carro={carro} onQuitar={quitar} onComprarTodo={comprarTodo} onSeguirComprando={() => setVista('catalogo')} />
        </main>
      ) : (vista === 'login' || vista === 'registro') && !sesion ? (
        <main>
          <Autenticacion
            key={vista}
            modo={vista}
            onEntrar={entrar}
            onCambiarModo={() => setVista(vista === 'login' ? 'registro' : 'login')}
            onCancelar={() => setVista('catalogo')}
          />
        </main>
      ) : (
      <main>
        <Buscador
          ocupado={cargando}
          onBuscar={(texto) => consultar(() => buscarLibros(texto))}
          onLimpiar={() => consultar(listarLibros)}
        />
        <button className="enlace" onClick={() => setAvanzada(!avanzada)}>
          {avanzada ? 'Ocultar búsqueda avanzada' : 'Búsqueda avanzada'}
        </button>
        {avanzada && (
          <FiltrosAvanzados
            categorias={categorias}
            ocupado={cargando}
            onFiltrar={(filtros) => consultar(() => filtrarLibros(filtros))}
            onLimpiar={() => consultar(listarLibros)}
          />
        )}

        {error && <p className="error">No se pudo cargar el catálogo: {error}</p>}
        {cargando && <p>Cargando…</p>}
        {!cargando && !error && libros.length === 0 && <p>No se encontraron libros con esa búsqueda.</p>}
        {!error && <p className="conteo">{libros.length} libro(s)</p>}

        <section className="cuadricula">
          {libros.map((l) => <TarjetaLibro key={l.id} libro={l} onAbrir={setAbierto} />)}
        </section>
      </main>
      )}

      {abierto && (
        <FichaLibro
          id={abierto}
          conSesion={Boolean(sesion)}
          onAgregar={agregar}
          onComprar={comprar}
          onIniciarSesion={() => { setAbierto(null); setVista('login'); }}
          onCerrar={() => setAbierto(null)}
        />
      )}
    </>
  );
}
