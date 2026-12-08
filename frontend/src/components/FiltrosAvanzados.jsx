import { useState } from 'react';

const VACIO = { categoria: '', autor: '', anio_min: '', anio_max: '', precio_min: '', precio_max: '', solo_disponibles: false };

// Búsqueda avanzada: varios filtros combinados.
export default function FiltrosAvanzados({ categorias, onFiltrar, onLimpiar, ocupado }) {
  const [f, setF] = useState(VACIO);
  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function enviar(e) {
    e.preventDefault();
    onFiltrar({ ...f, autor: f.autor.trim() });
  }
  function limpiar() {
    setF(VACIO);
    onLimpiar();
  }

  return (
    <form className="filtros" onSubmit={enviar}>
      <label>Categoría
        <select value={f.categoria} onChange={cambiar('categoria')}>
          <option value="">Todas</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <label>Autor
        <input value={f.autor} onChange={cambiar('autor')} placeholder="Ej. Borges" />
      </label>
      <label>Año desde
        <input type="number" value={f.anio_min} onChange={cambiar('anio_min')} />
      </label>
      <label>Año hasta
        <input type="number" value={f.anio_max} onChange={cambiar('anio_max')} />
      </label>
      <label>Precio mínimo
        <input type="number" min="0" value={f.precio_min} onChange={cambiar('precio_min')} />
      </label>
      <label>Precio máximo
        <input type="number" min="0" value={f.precio_max} onChange={cambiar('precio_max')} />
      </label>
      <label className="casilla">
        <input type="checkbox" checked={f.solo_disponibles} onChange={cambiar('solo_disponibles')} />
        Solo con existencias
      </label>
      <div className="acciones">
        <button type="submit" disabled={ocupado}>Aplicar filtros</button>
        <button type="button" className="secundario" onClick={limpiar}>Limpiar</button>
      </div>
    </form>
  );
}
