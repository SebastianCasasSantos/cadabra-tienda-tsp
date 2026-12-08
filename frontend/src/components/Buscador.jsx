import { useState } from 'react';

// Búsqueda básica: un solo campo de texto (título o autor).
export default function Buscador({ onBuscar, onLimpiar, ocupado }) {
  const [texto, setTexto] = useState('');

  function enviar(e) {
    e.preventDefault();
    onBuscar(texto.trim());
  }
  function limpiar() {
    setTexto('');
    onLimpiar();
  }

  return (
    <form className="buscador" onSubmit={enviar}>
      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar por título o autor…"
        aria-label="Buscar por título o autor"
      />
      <button type="submit" disabled={ocupado}>Buscar</button>
      <button type="button" className="secundario" onClick={limpiar}>Limpiar</button>
    </form>
  );
}
