import { useEffect, useRef, useState } from 'react';
import { listarLibros, buscarLibros, filtrarLibros } from './api.js';
import Buscador from './components/Buscador.jsx';
import FiltrosAvanzados from './components/FiltrosAvanzados.jsx';
import TarjetaLibro from './components/TarjetaLibro.jsx';
import FichaLibro from './components/FichaLibro.jsx';

export default function App() {
  const [libros, setLibros] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [avanzada, setAvanzada] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [abierto, setAbierto] = useState(null); // id del libro cuya ficha está abierta
  const ultimaPeticion = useRef(0);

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
      </header>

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

      {abierto && <FichaLibro id={abierto} onCerrar={() => setAbierto(null)} />}
    </>
  );
}
