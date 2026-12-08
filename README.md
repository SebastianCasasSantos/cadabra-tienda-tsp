# Cadabra - Tienda Virtual TSP

Catálogo virtual de libros de colección, hecho para el curso Desarrollo de software en equipos (TSP) del Politécnico Grancolombiano.

Tres capas: cliente en React, API REST en Node/Express con JWT, y base de datos PostgreSQL.

## Ramas
- `main`: solo código probado y listo para entrega.
- `develop`: integración continua.
- `feature/nombre-modulo`: trabajo de cada módulo.

## Módulos
| Módulo | Descripción |
|---|---|
| 1.1 Registro e inicio de sesión | Crear cuenta e iniciar sesión. La contraseña se guarda cifrada (bcrypt) y la sesión dura 8 horas (JWT). |
| 1.2 Búsqueda básica | Un campo de texto que busca por título o autor. |
| 1.3 Búsqueda avanzada | Filtros combinables: categoría, autor, rango de años, rango de precios y solo con existencias. |
| 1.4 Artículos y características | Catálogo de 20 libros con stock, imagen y descripción ampliada al hacer clic en la imagen. |
| 1.5 Compra por artículo | Comprar un libro con su cantidad, o todo el carro. Pide confirmación. |
| 1.6 Carro de compras | Agregar y quitar libros. Muestra la cantidad de artículos y el total. |
| 1.7 Historial de pedidos | Pedidos del usuario con sus ítems y totales. |

El carro, la compra y el historial requieren sesión iniciada.

## Estructura
```
db/         schema.sql (tablas) y seed.sql (20 libros)
backend/    API Express: server.js, auth.js, carrito.js, pedidos.js, db.js
frontend/   React + Vite: App.jsx, api.js y components/
```

## Requisitos
Node.js 20 o superior, PostgreSQL 16, Git y un navegador.

## Instalación

**1. Clonar**
```bash
git clone https://github.com/SebastianCasasSantos/cadabra-tienda-tsp.git
cd cadabra-tienda-tsp
git checkout feature/prototipo-catalogo
```

**2. Base de datos** (desde la raíz del repo)
```bash
createdb cadabra
psql cadabra -f db/schema.sql
psql cadabra -f db/seed.sql
```
Si PostgreSQL pide credenciales: `PGPASSWORD=postgres psql -h localhost -U postgres cadabra -f db/schema.sql`.

`schema.sql` borra y recrea todas las tablas, así que sirve para reiniciar los datos. Al hacerlo se pierden usuarios, carros y pedidos, y el navegador pedirá iniciar sesión de nuevo.

**3. Backend** (puerto 3001)
```bash
cd backend
npm install
npm start
```
El backend lee sus variables del entorno de la terminal, no de un archivo `.env`. Si no se definen, usa estos valores:

| Variable | Valor por defecto |
|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/cadabra` |
| `PORT` | `3001` |
| `JWT_SECRET` | `cadabra-clave-de-desarrollo` |

Por ejemplo: `DATABASE_URL=postgresql://usuario:clave@localhost:5432/cadabra npm start`.

Node no recarga el backend al guardar cambios; hay que detenerlo y volver a ejecutar `npm start`.

**4. Frontend** (puerto 5173), en otra terminal
```bash
cd frontend
npm install
npm start
```
Abrir `http://localhost:5173`. Vite reenvía `/api/...` al backend; para usar otro puerto: `API_URL=http://localhost:4000 npm start`.

## Probar el flujo
1. Registrarse desde la cabecera (no hay usuario de prueba fijo).
2. Buscar por título o autor, o abrir la búsqueda avanzada.
3. Hacer clic en la imagen de un libro para ver su ficha.
4. Agregar al carro o comprar directamente, y revisar «Carro» y «Mis pedidos».

## API
Todo se responde en JSON. Las rutas que requieren sesión esperan la cabecera `Authorization: Bearer <token>`, con el token que devuelven el registro y el login.

| Ruta | Sesión | Descripción |
|---|---|---|
| `POST /auth/register` | No | `{ nombre, email, password }`, mínimo 6 caracteres. Devuelve `{ usuario, token }`. |
| `POST /auth/login` | No | `{ email, password }`. Devuelve `{ usuario, token }`. |
| `GET /libros` | No | Lista los libros. Con `?q=texto` busca por título o autor. |
| `GET /libros/filtro` | No | Búsqueda avanzada: `categoria`, `autor`, `anio_min`, `anio_max`, `precio_min`, `precio_max`, `solo_disponibles=true`. |
| `GET /libros/:id` | No | Ficha del libro, con `descripcion_larga`. |
| `GET /carrito` | Sí | Contenido del carro, `cantidad_articulos` y `total`. |
| `POST /carrito` | Sí | `{ libro_id, cantidad }`. Agrega al carro sin pasar del stock. |
| `DELETE /carrito/:libro_id` | Sí | Quita un libro del carro. |
| `POST /pedidos` | Sí | `{ libro_id, cantidad }` compra ese libro. Sin cuerpo, compra todo el carro. |
| `GET /pedidos/usuario` | Sí | Historial del usuario, del más reciente al más antiguo. |

Ejemplos:
```bash
curl http://localhost:3001/libros
curl "http://localhost:3001/libros?q=borges"
curl "http://localhost:3001/libros/filtro?categoria=Novela&precio_max=120000"
```

## Diferencias con el diseño del Acta 3
- Se agregaron `GET /carrito` y `DELETE /carrito/:libro_id`, necesarios para ver y corregir el carro.
- `POST /pedidos` sin cuerpo compra el carro completo.
- `GET /libros?q=` busca por título y autor con un solo campo.
- La tabla `libros` suma las columnas `imagen` (opcional) y `descripcion_larga`.

## Reglas de negocio
- El stock nunca queda en negativo. La base tiene `CHECK (stock >= 0)` y el descuento es atómico (`UPDATE ... WHERE stock >= cantidad`) dentro de una transacción.
- Si falta stock de un libro al comprar el carro, no se compra nada.
- El precio es `numeric(10,2)` y cada pedido guarda el precio del momento de la compra.
- El carro guarda la cantidad por ítem y no permite superar el stock.

## Imágenes
Las portadas están en `frontend/public/portadas/` y cada libro las enlaza desde `seed.sql` (columna `libros.imagen`, por ejemplo `/portadas/rayuela.jpeg`). Vite las sirve en esa misma ruta.

Si un libro no tiene imagen, o el archivo no carga, la interfaz dibuja una portada con el título y el autor.

Para cambiar una portada se reemplaza el archivo, o se cambia su ruta sin reiniciar los datos:
```sql
UPDATE libros SET imagen = '/portadas/nueva.jpg' WHERE id = 1;
```

## Pruebas

### Backend (`backend/tests/`)
Un archivo por módulo. Se ejecutan contra la API real y una base de datos PostgreSQL, sin simulaciones.

| Archivo | Módulos |
|---|---|
| `auth.test.js` | 1.1 Registro e inicio de sesión |
| `libros.test.js` | 1.2 Búsqueda básica, 1.3 Búsqueda avanzada, 1.4 Artículos y características |
| `carrito.test.js` | 1.6 Carro de compras |
| `compra.test.js` | 1.5 Compra por artículo y del carro |
| `historial.test.js` | 1.7 Historial de pedidos |

Las pruebas **borran y recrean las tablas**, así que usan una base aparte, `cadabra_test`. Hay que crearla una vez:
```bash
createdb cadabra_test
```
Después:
```bash
cd backend
npm test
```
Para usar otra base: `TEST_DATABASE_URL=postgresql://usuario:clave@localhost:5432/otra_base npm test`. Las pruebas se niegan a correr contra la base `cadabra`.

Incluyen la prueba de dos compras simultáneas del último ejemplar, que necesita un PostgreSQL real.

### Frontend (`frontend/tests/`)
Vitest y React Testing Library. La API se simula, así que no hace falta backend ni base de datos.

| Archivo | Qué prueba |
|---|---|
| `autenticacion.test.jsx` | 1.1 Formularios de registro e inicio de sesión |
| `busquedas.test.jsx` | 1.2 Búsqueda básica y 1.3 filtros de la búsqueda avanzada |
| `catalogo.test.jsx` | 1.4 Tarjeta, portada y ficha del libro |
| `compra.test.jsx` | 1.5 Compra desde la ficha: confirmación, errores y cantidad |
| `carro.test.jsx` | 1.6 Carro de compras y compra del carro completo |
| `pedidos.test.jsx` | 1.7 Historial de pedidos |
| `app.test.jsx` | Pantalla completa: sesión, catálogo, carro, compra e historial integrados |
| `api.test.js` | Llamadas al backend y almacenamiento de la sesión |

```bash
cd frontend
npm test
```
