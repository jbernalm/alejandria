'use strict';
/* Alejandría · busca los datos de un código: libros en Google Books y Open Library; lo demás en UPCitemdb.
   De este móvil solo sale el código de barras. */
const Catalogo = (() => {
  const L = DB.local;
  const estado = new Map(); // id → '' buscando | texto del problema (solo en memoria)
  let andando = false, alPintar = () => {}, pausaUpc = 0;

  class Red extends Error {}
  async function pedir(url, nombre) {
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 20000); let r;
    try { r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch (e) { throw new Red(navigator.onLine ? `${nombre} no responde` : 'Sin conexión'); } finally { clearTimeout(tm); }
    if (r.status === 404) return null;
    if (r.status === 429) throw new Red(`${nombre} ha llegado a su límite de consultas`);
    if (!r.ok) throw new Red([400, 401, 403].includes(r.status) ? `${nombre} no acepta la clave` : `${nombre} ha dado un error`);
    try { return await r.json(); } catch (e) { throw new Red(`${nombre} ha dado un error`); }
  }
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n || 200) : '');
  const https = (u) => { try { const a = new URL(String(u).replace(/^http:/, 'https:')); return a.protocol === 'https:' ? a.href : ''; } catch (e) { return ''; } };
  const MESES = { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, oct: 10, nov: 11, dec: 12, dic: 12 };
  function fecha(v) {
    v = s(v); if (M.pub(v)) return v;
    const a = /\b(1[4-9]\d\d|20\d\d)\b/.exec(v); if (!a) return '';
    const m = MESES[(/[a-z]{3}/i.exec(v) || [''])[0].toLowerCase()];
    return m ? `${a[1]}-${String(m).padStart(2, '0')}` : a[1];
  }
  // Las materias llegan en inglés: se pasan las habituales y las demás se dejan fuera
  const GENEROS = { fiction: 'Narrativa', 'juvenile fiction': 'Infantil', 'juvenile nonfiction': 'Infantil', 'young adult fiction': 'Juvenil', 'comics & graphic novels': 'Cómic', 'biography & autobiography': 'Biografía', history: 'Historia', poetry: 'Poesía', drama: 'Teatro',
    philosophy: 'Filosofía', religion: 'Religión', psychology: 'Psicología', science: 'Ciencia', 'social science': 'Ciencias sociales', 'political science': 'Política', art: 'Arte', photography: 'Fotografía', architecture: 'Arquitectura', travel: 'Viajes', cooking: 'Cocina',
    'literary criticism': 'Ensayo', 'literary collections': 'Ensayo', essays: 'Ensayo', romance: 'Romántica', fantasy: 'Fantasía', 'fantasy fiction': 'Fantasía', 'science fiction': 'Ciencia ficción', horror: 'Terror', thrillers: 'Suspense', 'mystery & detective': 'Policíaca', 'detective and mystery stories': 'Policíaca', historical: 'Novela histórica', 'historical fiction': 'Novela histórica', humor: 'Humor', music: 'Música', nature: 'Naturaleza', 'self-help': 'Autoayuda', 'business & economics': 'Economía', computers: 'Informática', mathematics: 'Matemáticas', 'technology & engineering': 'Tecnología', education: 'Educación', law: 'Derecho', 'health & fitness': 'Salud', 'language arts & disciplines': 'Lengua', geography: 'Geografía',
    novela: 'Narrativa', historia: 'Historia', 'poesía': 'Poesía', teatro: 'Teatro', ensayo: 'Ensayo', 'geografía': 'Geografía', 'filosofía': 'Filosofía' };
  function genero(l) { // la más concreta: «Fiction / Fantasy / General» → Fantasía
    const g = []; (Array.isArray(l) ? l : []).slice(0, 40).forEach((x) => String(x && x.name ? x.name : x).split(/\s*[/,]\s+|\s+\/\s*|\//).forEach((y) => { const k = GENEROS[y.trim().toLowerCase()]; if (k && !g.includes(k)) g.push(k); }));
    return g.find((x) => x !== 'Narrativa' && !(x === 'Historia' && g.includes('Narrativa'))) || g[0] || '';
  }
  const junta = (l) => [...new Set((Array.isArray(l) ? l : []).map((x) => s(x && x.name ? x.name : x)).filter(Boolean))].slice(0, 4).join(', ').slice(0, 200);
  const cm = (x) => { const n = parseFloat(String(x || '').replace(',', '.')); return n >= 0.2 && n <= 80 ? M.medida(n) : 0; };

  async function google(c) {
    const clave = DB.ajustes().claveLibros, q = (r, p) => pedir(`https://www.googleapis.com/books/v1/volumes${r}?${new URLSearchParams({ ...p, country: 'ES', ...(clave ? { key: clave } : {}) })}`, 'Google Books');
    const j = await q('', { q: `isbn:${c}` }), x = j && (j.items || []).find((i) => i && i.volumeInfo && s(i.volumeInfo.title));
    if (!x) return null;
    let v = x.volumeInfo; try { const y = await q('/' + encodeURIComponent(x.id), {}); if (y && y.volumeInfo) v = { ...v, ...y.volumeInfo }; } catch (e) { /* con lo de la lista basta */ }
    const d = v.dimensions || {}, im = v.imageLinks || {};
    return { nombre: s(v.title) + (s(v.subtitle) ? `. ${s(v.subtitle)}` : ''), autor: junta(v.authors), editorial: s(v.publisher, 120).replace(/^"|"$/g, ''), pub: fecha(v.publishedDate), pags: Number(v.pageCount) || 0, genero: genero(v.categories),
      alto: cm(d.height), ancho: cm(d.width), grosor: cm(d.thickness), fotos: [im.large, im.medium, im.small, im.thumbnail].map(https).filter(Boolean) };
  }
  async function openLibrary(c) {
    const p = `https://openlibrary.org/api/books?${new URLSearchParams({ bibkeys: `ISBN:${c}`, format: 'json' })}`;
    const [a, b] = await Promise.all([pedir(`${p}&jscmd=data`, 'Open Library'), pedir(`${p}&jscmd=details`, 'Open Library').catch(() => null)]);
    const v = a && a[`ISBN:${c}`]; if (!v || !s(v.title)) return null;
    const e = (b && b[`ISBN:${c}`] && b[`ISBN:${c}`].details) || {}, cv = v.cover || {};
    return { nombre: s(v.title) + (s(v.subtitle) ? `. ${s(v.subtitle)}` : ''), autor: junta(v.authors), editorial: junta((v.publishers || []).slice(0, 1)).slice(0, 120), pub: fecha(v.publish_date), pags: Number(v.number_of_pages) || 0, genero: genero(v.subjects), ...M.leerMedidas(e.physical_dimensions), fotos: [cv.large, cv.medium].map(https).filter(Boolean) };
  }
  async function producto(c) {
    let j = null;
    if (Date.now() < pausaUpc) throw new Red('UPCitemdb ha llegado a su límite de consultas');
    try { j = await pedir(`https://api.upcitemdb.com/prod/trial/lookup?upc=${c}`, 'UPCitemdb'); } catch (e) {
      if (/límite/.test(e.message)) { pausaUpc = Date.now() + 65000; if (!Sync.lista()) throw e; }
      if (!Sync.lista() || !navigator.onLine) throw e;
      j = (await Sync.llamar({ accion: 'buscarCodigo', codigo: c })).datos; // si la web no deja leerla desde el móvil, lo pide el script
    }
    const x = j && Array.isArray(j.items) && j.items[0]; if (!x || !s(x.title)) return null;
    return { nombre: s(x.title), autor: '', editorial: s(x.brand, 120), pub: '', pags: 0, genero: '', ...M.leerMedidas(x.dimension), fotos: (Array.isArray(x.images) ? x.images : []).slice(0, 4).map(https).filter(Boolean) };
  }
  async function buscar(c) {
    if (!M.esLibro(c)) return producto(c);
    const [g, o] = await Promise.allSettled([google(c), openLibrary(c)]), a = g.value, b = o.value;
    if (!a && !b) { const m = [g, o].find((x) => x.status === 'rejected'); if (m) throw m.reason; return null; }
    const r = { ...(b || {}), fotos: [] };
    for (const [k, v] of Object.entries(a || {})) if (v && k !== 'fotos') r[k] = v;
    if (b && b.alto && a && !(a.alto && a.grosor)) Object.assign(r, { alto: b.alto, ancho: b.ancho, grosor: b.grosor }); // las tres del mismo sitio
    r.fotos = [...((a && a.fotos) || []), ...((b && b.fotos) || [])];
    return r;
  }

  async function bajarFoto(u) {
    try {
      const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }), b = r.ok ? await r.blob() : null;
      if (b && /^image\//.test(b.type) && b.size > 900 && b.size < 25e6) return b;
    } catch (e) { /* la web no deja: se prueba con el script */ }
    if (!Sync.lista()) return null;
    try { const j = await Sync.llamar({ accion: 'leerFoto', url: u }); return j.datos ? Sync.de64(j.datos) : null; } catch (e) { return null; }
  }

  // Rellena solo lo que está vacío
  async function completar(d, r) {
    const n = {};
    for (const k of ['nombre', 'autor', 'editorial', 'pub', 'genero']) if (r[k] && !d[k]) n[k] = r[k];
    if (r.pags > 0 && !d.pags) n.pags = Math.min(99999, Math.round(r.pags));
    if (r.genero === 'Cómic' && d.tipo === 'libro' && DB.ajustes().tipos.some((t) => t.id === 'comic')) n.tipo = 'comic';
    if (d.fmt !== 'd') {
      if (r.alto && (!d.alto || d.estA)) { n.alto = r.alto; n.estA = false; n.ancho = r.ancho || (d.alto && d.ancho ? M.medida(r.alto * d.ancho / d.alto) : 0); }
      if (r.grosor && (!d.grosor || d.estG)) { n.grosor = r.grosor; n.estG = false; }
      Object.assign(n, M.estimar({ ...d, ...n, estA: n.alto ? false : d.estA, estG: n.grosor ? false : d.estG }, DB.tipo(d.tipo).v));
    }
    if (!d.foto) for (const u of (r.fotos || []).slice(0, 3)) {
      const b = await bajarFoto(u); if (!b) continue;
      try { n.foto = await DB.ponerFoto(b); break; } catch (e) { /* no era una imagen */ }
    }
    if (n.foto && !d.colorM) n.color = await DB.colorDe(n.foto).catch(() => '');
    return n;
  }

  /* ---------- cola: se vacía sola cuando hay conexión ---------- */
  const quita = (id) => { L.cola = L.cola.filter((x) => x !== id); DB.guardarLocal(); };
  function encolar(id) { if (!L.cola.includes(id)) { L.cola.push(id); DB.guardarLocal(); } estado.set(id, ''); vaciar(); }
  async function vaciar() {
    if (andando) return; andando = true;
    try {
      for (const id of [...L.cola]) {
        const r = DB.uno(id); if (!r || !r.d.codigo) { quita(id); continue; }
        if (!navigator.onLine) { estado.set(id, 'Sin conexión: se buscará al volver'); continue; }
        estado.set(id, ''); alPintar();
        try {
          const x = await buscar(r.d.codigo), y = DB.uno(id);
          if (x && y) { const n = await completar(y.d, x); const z = DB.uno(id); if (z) { for (const k of Object.keys(n)) if (z.t[k] > y.mod) delete n[k]; await DB.cambiar(id, 'objeto', n); } estado.delete(id); } else estado.set(id, 'No aparece en los catálogos');
          quita(id);
        } catch (e) { if (!(e instanceof Red) && !/script|hoja|Clave|clave/.test(e.message)) quita(id); estado.set(id, e.message); }
        alPintar();
      }
    } finally { andando = false; alPintar(); }
    if (navigator.onLine && L.cola.some((id) => !estado.has(id) || estado.get(id) === '')) vaciar(); // han entrado más mientras tanto
  }
  return { encolar, vaciar, buscar, completar, bajarFoto, estado, buscando: (id) => L.cola.includes(id) && estado.get(id) === '', set alPintar(f) { alPintar = f; } };
})();
