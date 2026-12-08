// Llamadas al backend. Todas pasan por el proxy /api (ver vite.config.js).
async function pedir(ruta, opciones) {
  const respuesta = await fetch(`/api${ruta}`, opciones);
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const error = new Error(cuerpo?.error || `Error ${respuesta.status}`);
    error.status = respuesta.status; // permite detectar 401 (sesión vencida)
    throw error;
  }
  return cuerpo;
}

export const listarLibros = () => pedir('/libros');

export const buscarLibros = (texto) => pedir(`/libros?q=${encodeURIComponent(texto)}`);

// filtros: { categoria, autor, anio_min, anio_max, precio_min, precio_max, solo_disponibles }
export function filtrarLibros(filtros) {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== '' && valor !== false && valor != null) params.set(clave, valor);
  }
  return pedir(`/libros/filtro?${params}`);
}

export const obtenerLibro = (id) => pedir(`/libros/${id}`);

const enviarJson = (ruta, datos) => pedir(ruta, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(datos),
});

// Ambas devuelven { usuario, token }.
export const registrar = (datos) => enviarJson('/auth/register', datos);
export const iniciarSesion = (datos) => enviarJson('/auth/login', datos);

// Carro de compras (requiere la sesión: se envía el token). Todas devuelven { items, cantidad_articulos, total }.
const conToken = (token, extra = {}) => ({ ...extra, headers: { ...extra.headers, Authorization: `Bearer ${token}` } });

export const obtenerCarro = (token) => pedir('/carrito', conToken(token));

export const agregarAlCarro = (token, libroId, cantidad) => pedir('/carrito', conToken(token, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ libro_id: libroId, cantidad }),
}));

export const quitarDelCarro = (token, libroId) => pedir(`/carrito/${libroId}`, conToken(token, { method: 'DELETE' }));

// Compra por artículo (requiere sesión). Devuelve el pedido: { id, total, creado_en, items }.
export const comprarLibro = (token, libroId, cantidad) => pedir('/pedidos', conToken(token, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ libro_id: libroId, cantidad }),
}));

// Compra todo el carro (POST /pedidos sin cuerpo). Devuelve el pedido con todos sus ítems.
export const comprarCarro = (token) => pedir('/pedidos', conToken(token, { method: 'POST' }));

// Historial de pedidos del usuario: [{ id, total, creado_en, items: [{ libro_id, titulo, cantidad, precio_unitario }] }]
export const obtenerPedidos = (token) => pedir('/pedidos/usuario', conToken(token));
