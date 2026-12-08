// Datos de ejemplo para las pruebas.
export const libro = (extra = {}) => ({
  id: 1, titulo: 'Cien años de soledad', autor: 'Gabriel García Márquez', categoria: 'Novela', anio: 1967,
  precio: 185000, stock: 6, descripcion: 'La saga de los Buendía en Macondo.', imagen: null, ...extra,
});

export const fichaLibro = (extra = {}) => libro({
  descripcion_larga: 'Publicada en 1967, narra la historia de la familia Buendía a lo largo de siete generaciones.', ...extra,
});

export const linea = (extra = {}) => ({
  libro_id: 4, titulo: 'Pedro Páramo', autor: 'Juan Rulfo', imagen: null, stock: 8, cantidad: 2, precio: 98000, subtotal: 196000, ...extra,
});

export const carro = (items = [linea()]) => ({
  items,
  cantidad_articulos: items.reduce((s, i) => s + i.cantidad, 0),
  total: items.reduce((s, i) => s + i.subtotal, 0),
});

export const pedido = (extra = {}) => ({
  id: 7, total: 196000, creado_en: '2026-12-08T15:30:00.000Z',
  items: [{ libro_id: 4, titulo: 'Pedro Páramo', cantidad: 2, precio_unitario: 98000 }], ...extra,
});
