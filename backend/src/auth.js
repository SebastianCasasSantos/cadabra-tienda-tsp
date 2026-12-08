// Módulo 1.1: registro e inicio de sesión (POST /auth/register y POST /auth/login).
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'cadabra-clave-de-desarrollo';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const crearToken = (usuario) => jwt.sign({ id: usuario.id, nombre: usuario.nombre }, JWT_SECRET, { expiresIn: '8h' });

router.post('/register', async (req, res) => {
  const nombre = String(req.body?.nombre ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!nombre || !email || !password) {
    return res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorios' });
  }
  if (!EMAIL.test(email)) return res.status(400).json({ error: 'El correo no es válido' });
  if (password.length < 6) return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });

  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO usuarios (nombre, email, password_hash) VALUES ($1, $2, $3) RETURNING id, nombre, email',
      [nombre, email, hash]);
    res.status(201).json({ usuario: rows[0], token: crearToken(rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ese correo ya está registrado' });
    console.error(err);
    res.status(500).json({ error: 'Error al registrar el usuario' });
  }
});

router.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!email || !password) return res.status(400).json({ error: 'Correo y contraseña son obligatorios' });

  try {
    const { rows } = await pool.query('SELECT id, nombre, email, password_hash FROM usuarios WHERE email = $1', [email]);
    const usuario = rows[0];
    // Mismo mensaje si el correo no existe o la contraseña es incorrecta.
    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }
    res.json({ usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email }, token: crearToken(usuario) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// Middleware: exige una sesión iniciada (cabecera Authorization: Bearer <token>).
// Además de validar el token comprueba que el usuario siga existiendo (p. ej. si se recreó la base).
export async function requerirSesion(req, res, next) {
  const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) return res.status(401).json({ error: 'Debes iniciar sesión' });
  try {
    req.usuario = jwt.verify(token, JWT_SECRET); // { id, nombre }
  } catch {
    return res.status(401).json({ error: 'Tu sesión no es válida o venció, inicia sesión de nuevo' });
  }
  try {
    const { rows } = await pool.query('SELECT 1 FROM usuarios WHERE id = $1', [req.usuario.id]);
    if (rows.length === 0) return res.status(401).json({ error: 'Tu sesión no es válida o venció, inicia sesión de nuevo' });
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al validar la sesión' });
  }
}

export default router;
