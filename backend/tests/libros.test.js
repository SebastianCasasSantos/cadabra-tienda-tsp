// Módulos 1.2 (búsqueda básica), 1.3 (búsqueda avanzada) y 1.4 (artículos y características).
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { iniciar, cerrar, api, sql } from './helpers.js';

before(iniciar);
after(cerrar);

describe('1.4 Artículos y características', () => {
  test('el catálogo tiene al menos 20 libros', async () => {
    const r = await api('GET', '/libros');
    assert.equal(r.status, 200);
    assert.ok(r.cuerpo.length >= 20);
  });

  test('cada libro trae los datos de la ficha (stock, precio numérico, imagen)', async () => {
    const [libro] = (await api('GET', '/libros')).cuerpo;
    for (const campo of ['id', 'titulo', 'autor', 'categoria', 'anio', 'precio', 'stock', 'descripcion', 'imagen']) {
      assert.ok(campo in libro, `falta ${campo}`);
    }
    assert.equal(typeof libro.precio, 'number');
    assert.equal(typeof libro.stock, 'number');
  });

  test('GET /libros/:id devuelve la descripción ampliada, que la lista no trae', async () => {
    const lista = (await api('GET', '/libros')).cuerpo;
    assert.ok(lista.every((l) => !('descripcion_larga' in l)));
    const ficha = (await api('GET', '/libros/1')).cuerpo;
    assert.ok(ficha.descripcion_larga.length > ficha.descripcion.length);
  });

  test('todos los libros tienen descripción ampliada', async () => {
    const lista = (await api('GET', '/libros')).cuerpo;
    for (const l of lista) {
      const ficha = (await api('GET', `/libros/${l.id}`)).cuerpo;
      assert.ok(ficha.descripcion_larga?.trim(), `libro ${l.id} sin descripción ampliada`);
    }
  });

  test('cada libro tiene imagen y el archivo existe en frontend/public', async () => {
    const lista = (await api('GET', '/libros')).cuerpo;
    for (const l of lista) {
      assert.ok(l.imagen?.startsWith('/portadas/'), `${l.titulo} no tiene imagen`);
      await access(new URL(`../../frontend/public${l.imagen}`, import.meta.url)).catch(() => {
        assert.fail(`no existe el archivo de ${l.titulo}: ${l.imagen}`);
      });
    }
  });

  test('un libro inexistente da 404 y un id inválido da 400', async () => {
    assert.equal((await api('GET', '/libros/99999')).status, 404);
    for (const id of ['abc', '0', '-1', '1.5']) {
      assert.equal((await api('GET', `/libros/${id}`)).status, 400, id);
    }
  });
});

describe('1.2 Búsqueda básica', () => {
  const titulos = async (q) => (await api('GET', `/libros?q=${encodeURIComponent(q)}`)).cuerpo.map((l) => l.titulo);

  test('busca por título, sin distinguir mayúsculas', async () => {
    assert.deepEqual(await titulos('SOLEDAD'), ['Cien años de soledad']);
  });

  test('busca por autor', async () => {
    const r = await titulos('borges');
    assert.deepEqual(r.sort(), ['El Aleph', 'Ficciones']);
  });

  test('la búsqueda es parcial', async () => {
    assert.ok((await titulos('hob')).includes('El hobbit'));
  });

  test('sin coincidencias devuelve una lista vacía', async () => {
    assert.deepEqual(await titulos('zzzz'), []);
  });

  test('% y _ se buscan como texto, no como comodines', async () => {
    assert.deepEqual(await titulos('%'), []);
    assert.deepEqual(await titulos('_'), []);
  });

  test('un texto vacío devuelve todo el catálogo', async () => {
    assert.ok((await titulos('   ')).length >= 20);
  });
});

describe('1.3 Búsqueda avanzada', () => {
  const filtrar = async (consulta) => (await api('GET', `/libros/filtro?${consulta}`)).cuerpo;

  test('sin filtros devuelve todo el catálogo', async () => {
    assert.ok((await filtrar('')).length >= 20);
  });

  test('filtra por categoría sin distinguir mayúsculas', async () => {
    const r = await filtrar('categoria=ciencia%20ficci%C3%B3n');
    assert.ok(r.length >= 1);
    assert.ok(r.every((l) => l.categoria === 'Ciencia ficción'));
  });

  test('filtra por autor (parcial)', async () => {
    const r = await filtrar('autor=tolkien');
    assert.ok(r.length >= 1);
    assert.ok(r.every((l) => l.autor.includes('Tolkien')));
  });

  test('filtra por rango de años', async () => {
    const r = await filtrar('anio_min=1940&anio_max=1950');
    assert.ok(r.length >= 1);
    assert.ok(r.every((l) => l.anio >= 1940 && l.anio <= 1950));
  });

  test('filtra por rango de precios', async () => {
    const r = await filtrar('precio_min=100000&precio_max=120000');
    assert.ok(r.length >= 1);
    assert.ok(r.every((l) => l.precio >= 100000 && l.precio <= 120000));
  });

  test('combina varios filtros con AND', async () => {
    const r = await filtrar('categoria=Novela&precio_max=120000&anio_min=1960');
    assert.ok(r.length >= 1);
    assert.ok(r.every((l) => l.categoria === 'Novela' && l.precio <= 120000 && l.anio >= 1960));
  });

  test('un filtro sin resultados devuelve una lista vacía', async () => {
    assert.deepEqual(await filtrar('categoria=NoExiste'), []);
  });

  test('un valor numérico inválido da 400', async () => {
    assert.equal((await api('GET', '/libros/filtro?precio_max=abc')).status, 400);
    assert.equal((await api('GET', '/libros/filtro?anio_min=xx')).status, 400);
  });

  test('solo_disponibles excluye los libros agotados', async () => {
    await sql('UPDATE libros SET stock = 0 WHERE id = 2');
    const todos = await filtrar('');
    const disponibles = await filtrar('solo_disponibles=true');
    assert.ok(todos.some((l) => l.id === 2));
    assert.ok(disponibles.every((l) => l.stock > 0));
    assert.ok(!disponibles.some((l) => l.id === 2));
  });

  test('los filtros vacíos se ignoran', async () => {
    assert.ok((await filtrar('precio_min=&anio_max=&autor=')).length >= 20);
  });
});
