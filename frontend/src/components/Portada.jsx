import { useState } from 'react';

const COLORES = ['#7c2d12', '#1e3a8a', '#14532d', '#581c87', '#831843', '#134e4a', '#713f12'];

// Muestra la imagen del libro; si no tiene (o no carga) dibuja una portada con su título.
export default function Portada({ libro }) {
  const [fallo, setFallo] = useState(false);
  if (libro.imagen && !fallo) {
    return <img className="portada" src={libro.imagen} alt={`Portada de ${libro.titulo}`} onError={() => setFallo(true)} />;
  }
  return (
    <div className="portada portada-generica" style={{ background: COLORES[libro.id % COLORES.length] }} role="img" aria-label={`Portada de ${libro.titulo}`}>
      <strong>{libro.titulo}</strong>
      <span>{libro.autor}</span>
    </div>
  );
}
