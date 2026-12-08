# cadabra-tienda-tsp
# Cadabra - Tienda Virtual TSP
- Rama `main`: Solo código probado y listo para entrega.
- Rama `develop`: Integración continua.
- Ramas `feature/nombre-modulo`: Para trabajar módulos individuales.

## Ejecutar el backend
Requisitos: Node.js 20 y PostgreSQL 16.

1. Crear la base de datos y cargar el esquema y los datos:
   ```
   createdb cadabra
   psql cadabra -f db/schema.sql
   psql cadabra -f db/seed.sql
   ```
2. Backend (usa `DATABASE_URL` y `PORT`, ver `backend/.env.example`):
   ```
   cd backend
   npm install
   npm start
   ```
3. Probar: `curl http://localhost:3001/libros`
