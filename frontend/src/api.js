// Llamadas al backend. Todas pasan por el proxy /api (ver vite.config.js).
async function pedir(ruta, opciones) {
  const respuesta = await fetch(`/api${ruta}`, opciones);
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new Error(cuerpo?.error || `Error ${respuesta.status}`);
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
