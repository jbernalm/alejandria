'use strict';
/* Alejandría · busca los datos de un código.
   Libros: Biblioteca Nacional (por el script), Google Books y Open Library. Revistas: Biblioteca Nacional y lo que ya
   sepa la app. Juegos de mesa: GameUPC (por el script). Lo demás: UPCitemdb. */
const Catalogo = (() => {
  const L = DB.local;
  const estado = new Map(); // id → '' buscando | texto del problema (solo en memoria)
  let andando = false, alPintar = () => {}, revisando = false;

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
    essays: 'Ensayo', romance: 'Romántica', fantasy: 'Fantasía', 'fantasy fiction': 'Fantasía', 'science fiction': 'Ciencia ficción', horror: 'Terror', thrillers: 'Suspense', 'mystery & detective': 'Policíaca', 'detective and mystery stories': 'Policíaca', historical: 'Novela histórica', 'historical fiction': 'Novela histórica', humor: 'Humor', music: 'Música', nature: 'Naturaleza', 'self-help': 'Autoayuda', 'business & economics': 'Economía', computers: 'Informática', mathematics: 'Matemáticas', 'technology & engineering': 'Tecnología', education: 'Educación', law: 'Derecho', 'health & fitness': 'Salud', 'language arts & disciplines': 'Lengua', geography: 'Geografía',
    novela: 'Narrativa', historia: 'Historia', 'poesía': 'Poesía', teatro: 'Teatro', ensayo: 'Ensayo', 'geografía': 'Geografía', 'filosofía': 'Filosofía' };
  function genero(l) { // la más concreta: «Fiction / Fantasy / General» → Fantasía
    const g = []; (Array.isArray(l) ? l : []).slice(0, 40).forEach((x) => String(x && x.name ? x.name : x).split(/\s*[/,]\s+|\s+\/\s*|\//).forEach((y) => { const k = GENEROS[y.trim().toLowerCase()]; if (k && !g.includes(k)) g.push(k); }));
    return g.find((x) => x !== 'Narrativa' && !(x === 'Historia' && g.includes('Narrativa'))) || g[0] || '';
  }
  const junta = (l) => [...new Set((Array.isArray(l) ? l : []).map((x) => s(x && x.name ? x.name : x)).filter(Boolean))].slice(0, 4).join(', ').slice(0, 200);
  const cm = (x) => { const n = parseFloat(String(x || '').replace(',', '.')); return n >= 0.2 && n <= 80 ? M.medida(n) : 0; };

  /* Cada edición: { src, nombre, autor, editorial, pub, pags, alto, ancho, grosor, genero, edic, isbn, exacta, fotos } */
  const soloIsbn = (x) => String(x || '').toUpperCase().replace(/[^\dX]/g, '');
  const mismo = (l, c) => l.some((x) => x === c || (x.length === 10 && x === M.isbn10(c)));

  function deGoogle(v, c) {
    const d = v.dimensions || {}, im = v.imageLinks || {}, ids = (Array.isArray(v.industryIdentifiers) ? v.industryIdentifiers : []).map((x) => soloIsbn(x && x.identifier));
    return { src: 'Google Books', nombre: s(v.title) + (s(v.subtitle) ? `. ${s(v.subtitle)}` : ''), autor: junta(v.authors), editorial: s(v.publisher, 120).replace(/^"|"$/g, ''), pub: fecha(v.publishedDate), pags: Number(v.pageCount) || 0, genero: genero(v.categories), edic: '',
      isbn: ids.find((x) => x.length === 13) || ids[0] || '', exacta: mismo(ids, c), alto: cm(d.height), ancho: cm(d.width), grosor: cm(d.thickness), fotos: [im.large, im.medium, im.small, im.thumbnail].map(https).filter(Boolean) };
  }
  const gb = (r, p) => { const clave = DB.ajustes().claveLibros; return pedir(`https://www.googleapis.com/books/v1/volumes${r}?${new URLSearchParams({ ...p, country: 'ES', ...(clave ? { key: clave } : {}) })}`, 'Google Books'); };
  async function google(c) { // solo es seguro si el ISBN que devuelve es el que se ha leído
    const j = await gb('', { q: `isbn:${c}` }), l = ((j && j.items) || []).filter((i) => i && i.volumeInfo && s(i.volumeInfo.title)).slice(0, 10), r = [];
    for (const x of l) {
      const e = deGoogle(x.volumeInfo, c);
      if (e.exacta && !r.some((y) => y.exacta)) { try { const y = await gb('/' + encodeURIComponent(x.id), {}); if (y && y.volumeInfo) { r.push({ ...deGoogle({ ...x.volumeInfo, ...y.volumeInfo }, c), exacta: true }); continue; } } catch (err) { /* con lo de la lista basta */ } }
      r.push(e);
    }
    return r;
  }
  async function openLibrary(c) {
    const p = `https://openlibrary.org/api/books?${new URLSearchParams({ bibkeys: `ISBN:${c}`, format: 'json' })}`;
    const [a, b] = await Promise.all([pedir(`${p}&jscmd=data`, 'Open Library'), pedir(`${p}&jscmd=details`, 'Open Library').catch(() => null)]);
    const v = a && a[`ISBN:${c}`]; if (!v || !s(v.title)) return [];
    const e = (b && b[`ISBN:${c}`] && b[`ISBN:${c}`].details) || {}, cv = v.cover || {};
    return [{ src: 'Open Library', nombre: s(v.title) + (s(v.subtitle) ? `. ${s(v.subtitle)}` : ''), autor: junta(v.authors), editorial: junta((v.publishers || []).slice(0, 1)).slice(0, 120), pub: fecha(v.publish_date), pags: Number(v.number_of_pages) || 0, genero: genero(v.subjects), edic: '', isbn: c, exacta: true, ...M.leerMedidas(e.physical_dimensions), fotos: [cv.large, cv.medium].map(https).filter(Boolean) }];
  }

  /* Biblioteca Nacional: fichas MARC 21 en XML */
  const LIT = /^(?:82|86|83|84|85|87)/;
  function cdu(l) { // clasificación decimal: «821.134.2-31» es novela; «-2», teatro
    for (const x of l) {
      const t = String(x).trim();
      if (/^087\.5|\(02\.053\.2\)|-93\b/.test(t)) return 'Infantil';
      if (/741\.5|\(084\.1\)/.test(t)) return 'Cómic';
      if (LIT.test(t)) {
        if (/\.0[679]\b|^82[.\-]?0|^82\.09/.test(t)) return 'Ensayo'; // estudios sobre literatura
        const f = /-(\d)/.exec(t); if (f) return { 1: 'Poesía', 2: 'Teatro', 3: 'Narrativa', 4: 'Ensayo', 5: 'Ensayo', 7: 'Humor', 9: 'Narrativa' }[f[1]] || '';
        continue;
      }
      const m = [[/^004/, 'Informática'], [/^159\.9/, 'Psicología'], [/^1/, 'Filosofía'], [/^2/, 'Religión'], [/^32/, 'Política'], [/^33/, 'Economía'], [/^34/, 'Derecho'], [/^37/, 'Educación'], [/^3/, 'Ciencias sociales'], [/^51/, 'Matemáticas'], [/^5/, 'Ciencia'], [/^61/, 'Salud'], [/^641/, 'Cocina'], [/^6/, 'Tecnología'], [/^72/, 'Arquitectura'], [/^77/, 'Fotografía'], [/^78/, 'Música'], [/^79/, 'Ocio'], [/^7/, 'Arte'], [/^8[01]/, 'Lengua'], [/^910\.4|^914|^915|^916|^917|^918|^919/, 'Viajes'], [/^91/, 'Geografía'], [/^929/, 'Biografía'], [/^9/, 'Historia']].find((y) => y[0].test(t));
      if (m) return m[1];
    }
    return '';
  }
  const alReves = (x) => { const m = /^([^,]+),\s*(.+)$/.exec(x); return m ? `${m[2]} ${m[1]}` : x; }; // «García Márquez, Gabriel»
  function deMarc(xml, c) {
    if (!xml) return [];
    const doc = new DOMParser().parseFromString(String(xml), 'text/xml'); if (doc.getElementsByTagName('parsererror').length) throw new Red('La Biblioteca Nacional ha dado un error');
    const campos = (n) => { const o = {}; for (const f of n.getElementsByTagNameNS('*', 'datafield')) { const k = {}; for (const y of f.children) (k[y.getAttribute('code')] = k[y.getAttribute('code')] || []).push(y.textContent.trim()); (o[f.getAttribute('tag')] = o[f.getAttribute('tag')] || []).push(k); } return o; };
    const pela = (x) => String(x || '').replace(/\s*[/:;,=]\s*$/, '').replace(/^\[(.*)\]$/, '$1').trim();
    return [...doc.getElementsByTagNameNS('*', 'recordData')].slice(0, 30).map((n) => {
      const o = campos(n), u = (t, k) => ((o[t] || []).map((x) => (x[k] || [])[0]).find(Boolean)) || '', t = (o['245'] || [])[0]; if (!t || !t.a) return null;
      const ids = (o['020'] || []).flatMap((x) => x.a || []).map((x) => soloIsbn(x).slice(0, 13)).map((x) => (x.length > 10 && x.length < 13 ? x.slice(0, 10) : x));
      const ext = u('300', 'a'), tam = u('300', 'c'), al = /(\d+(?:[.,]\d+)?)\s*(?:x\s*(\d+(?:[.,]\d+)?)\s*)?cm/i.exec(tam), pg = /(\d{1,5})\s*(?:p\b|p[aá]g|h\b)/i.exec(ext), autor = pela(u('100', 'a')) || pela(u('700', 'a')), anio = /\b(1[4-9]\d\d|20\d\d)\b/.exec(u('264', 'c') || u('260', 'c'));
      const nom = [pela(t.a[0]), ...(t.n || []).map(pela), ...(t.p || []).map(pela)].filter(Boolean).join('. ') + (t.b ? `. ${pela(t.b[0])}` : '');
      const n1 = al ? Number(al[1].replace(',', '.')) : 0, n2 = al && al[2] ? Number(al[2].replace(',', '.')) : 0;
      return { src: 'Biblioteca Nacional', nombre: nom.slice(0, 200), autor: alReves(autor).slice(0, 200), editorial: pela(u('264', 'b') || u('260', 'b')).slice(0, 120), pub: anio ? anio[1] : '', pags: pg ? Number(pg[1]) : 0, genero: cdu((o['080'] || []).flatMap((x) => x.a || [])), edic: u('250', 'a').replace(/^\[|\]$/g, '').slice(0, 60),
        isbn: ids[0] || '', exacta: !!c && mismo(ids, c), alto: M.medida(Math.max(n1, n2) > 80 ? 0 : Math.max(n1, n2)), ancho: n2 ? M.medida(Math.min(n1, n2)) : 0, grosor: 0, fotos: [] };
    }).filter(Boolean);
  }
  async function bne(p, c) { if (!Sync.lista()) return []; return deMarc((await conRed(Sync.llamar({ accion: 'bne', ...p }))).xml, c); }
  const conRed = (p) => p.catch((e) => { throw new Red(e.message); });

  const claveEd = (e) => [M.plano(e.editorial).replace(/[^a-z0-9]/g, '').slice(0, 12), e.pub.slice(0, 4), e.pags].join('|');
  const sinRepes = (l) => { const v = new Set(); return l.filter((e) => { const k = claveEd(e); return !v.has(k) && v.add(k); }); };
  const parecido = (a, b) => { const p = (x) => M.plano(x).split(/[^a-z0-9]+/).filter((y) => y.length > 3), x = p(a), y = new Set(p(b)); return !x.length || !y.size || x.some((z) => y.has(z)); };

  /* Libros con este ISBN. Hay duda si consta más de una edición con el mismo código, si no coincide ninguna
     o si los catálogos dicen cosas distintas */
  async function ediciones(c) {
    const r = await Promise.allSettled([bne({ isbn: c }, c), google(c), openLibrary(c)]), [b, g, o] = r.map((x) => (x.status === 'fulfilled' ? x.value : []));
    const eb = sinRepes(b.filter((e) => e.exacta)).sort((x, y) => (x.pub < y.pub ? 1 : -1)), eg = g.find((e) => e.exacta), eo = o[0], otras = [...g.filter((e) => !e.exacta), ...b.filter((e) => !e.exacta)];
    if (!eb.length && !eg && !eo && !otras.length) { const m = r.find((x) => x.status === 'rejected' && x.reason instanceof Red); if (m) throw m.reason; return { l: [], duda: false }; }
    const falta = !!DB.ajustes().claveLibros && r[1].status === 'rejected' && r[1].reason instanceof Red; // Google no ha contestado: queda pedir la portada
    const fotos = [...((eg && eg.fotos) || []), ...((eo && eo.fotos) || [])], uno = (k, ...l) => l.map((e) => e && e[k]).find(Boolean) || '';
    const junto = (x) => { // una edición, con lo que le falte tomado de las demás fichas del mismo ISBN
      const suya = (e) => (!e || (x && (!x.pub || e.pub.slice(0, 4) !== x.pub)) ? null : e), fg = suya(eg), fo = suya(eo); // si el año no es el mismo, puede ser otra edición: sus páginas y medidas no valen
      const med = [fg, fo].find((e) => e && e.alto && e.grosor) || {};
      return { src: uno('src', x, eg, eo), nombre: uno('nombre', eg, x, eo), autor: uno('autor', eg, x, eo), editorial: uno('editorial', x, eg, eo), pub: uno('pub', fg, x, fo), pags: uno('pags', x, fg, fo) || 0, genero: uno('genero', x, eg, eo), edic: uno('edic', x), isbn: c, exacta: true,
        alto: uno('alto', x, med, fg, fo) || 0, ancho: uno('ancho', x, med, fg, fo) || 0, grosor: med.grosor || 0, fotos };
    };
    const caras = [eg, eo].filter((e) => e && e.fotos.length).map((e) => ({ src: e.src, fotos: e.fotos }));
    if (eb.length > 1) return { l: eb.map(junto), duda: true, falta, caras };
    if (eb.length || eg || eo) return { l: [junto(eb[0] || null)], duda: !!(eb[0] && eg && !parecido(eb[0].nombre, eg.nombre)), falta, caras };
    return { l: sinRepes(otras), duda: true, lejos: true };
  }
  async function otrasEdiciones(d) { // por título y autor, para cuando ninguna es la vuestra
    const t = d.nombre.split(/[.:(]/)[0].trim(), a = M.primero(d.autor), ap = M.apellido(d.autor);
    const r = await Promise.allSettled([bne({ titulo: t, autor: ap }).then((l) => (l.length || !ap ? l : bne({ titulo: t }))), gb('', { q: `intitle:"${t}"${a ? ` inauthor:"${a}"` : ''}`, maxResults: '30' }).then((j) => ((j && j.items) || []).filter((i) => i && i.volumeInfo && s(i.volumeInfo.title)).map((i) => deGoogle(i.volumeInfo, d.codigo)))]);
    const l = r.flatMap((x) => (x.status === 'fulfilled' ? x.value : [])); if (!l.length) { const m = r.find((x) => x.status === 'rejected'); if (m) throw m.reason; }
    return sinRepes(l).filter((e) => e.editorial || e.pub).sort((x, y) => (x.pub < y.pub ? 1 : -1));
  }

  /* Juegos de mesa */
  const es = (v) => /spanish|español/i.test(v.idioma || '') || /spanish|español|\bES\b/.test(v.nombre || '');
  async function juegos(c, buscar) {
    const j = await conRed(Sync.llamar({ accion: 'juego', codigo: c.startsWith('0') ? c.slice(1) : c, ...(buscar ? { buscar } : {}) })); // los que empiezan por 0 constan con 12 cifras
    const l = (Array.isArray(j.juegos) ? j.juegos : []).filter((x) => x && s(x.nombre)).map((x) => {
      const vs = (Array.isArray(x.versiones) ? x.versiones : []).filter(Boolean), v = vs.length === 1 ? vs[0] : vs.find(es);
      return { src: 'GameUPC', nombre: s(x.nombre), autor: '', editorial: '', pub: fecha(String(x.pub || '')), pags: 0, genero: '', edic: v ? s(v.nombre, 60) : '', bgg: Number.isInteger(Number(x.bgg)) ? Number(x.bgg) : 0, confianza: Number(x.confianza) || 0, fotos: [v && v.foto, x.foto, v && v.mini, x.mini].map(https).filter(Boolean), mini: https((v && v.mini) || x.mini) };
    }).sort((a, b) => b.confianza - a.confianza);
    const [a, b] = l, seguro = a && ((j.estado === 'verified' && l.length === 1) || (a.confianza >= 80 && a.confianza - (b ? b.confianza : 0) >= 30));
    const caras = (Array.isArray(j.juegos) ? j.juegos : []).filter((x) => x && (!seguro || Number(x.bgg) === a.bgg)).slice(0, 3).flatMap((x) => [x, ...(Array.isArray(x.versiones) ? x.versiones : []).sort((p, q) => es(q) - es(p))]).filter((x) => x && (x.foto || x.mini)).map((x) => ({ src: s(x.nombre, 60), fotos: [x.foto, x.mini].map(https).filter(Boolean) }));
    return { l, duda: !!a && !seguro, lejos: !seguro, caras };
  }
  const CLASE = { strategygames: 'Estrategia', familygames: 'Familiar', partygames: 'Fiesta', abstracts: 'Abstracto', thematic: 'Temático', childrensgames: 'Infantil', wargames: 'Guerra', cgs: 'Cartas coleccionables' };
  // Con el permiso de BoardGameGeek: autores, editorial, clase y medidas de la caja
  async function conBgg(e) {
    const token = DB.ajustes().claveBgg; if (!token || !e.bgg) return e;
    try {
      const doc = new DOMParser().parseFromString((await Sync.llamar({ accion: 'bgg', token, id: e.bgg })).xml, 'text/xml'), it = doc.querySelector('items > item'); if (!it) return e;
      const de = (n, t) => [...n.children].filter((x) => x.tagName === 'link' && x.getAttribute('type') === t).map((x) => x.getAttribute('value')).filter((x) => x && x !== '(Uncredited)'), val = (n, k) => { const y = [...n.children].find((x) => x.tagName === k); return y ? Number(y.getAttribute('value')) || 0 : 0; };
      const vs = [...it.querySelectorAll('versions > item')], v = vs.find((x) => { const n = x.querySelector('name'); return e.edic && n && n.getAttribute('value') === e.edic; }) || vs.find((x) => de(x, 'language').includes('Spanish'));
      const cl = [...it.querySelectorAll('rank[type="family"]')].map((x) => CLASE[x.getAttribute('name')]).find(Boolean), m = v ? ['width', 'length', 'depth'].map((k) => val(v, k) * 2.54).filter((x) => x > 0.5 && x < 80).sort((a, b) => b - a) : [];
      const im = [...it.children].filter((x) => x.tagName === 'image' || x.tagName === 'thumbnail').sort((a) => (a.tagName === 'image' ? -1 : 1)).map((x) => https(x.textContent.trim())).filter(Boolean);
      return { ...e, ...(e.fotos && e.fotos.length ? {} : { fotos: im }), autor: de(it, 'boardgamedesigner').slice(0, 4).join(', '), editorial: ((v && de(v, 'boardgamepublisher')[0]) || '').slice(0, 120), genero: cl || '', ...(m.length === 3 ? { alto: M.medida(m[0]), ancho: M.medida(m[1]), grosor: M.medida(m[2]) } : {}) };
    } catch (err) { return e; } // sin esto también vale
  }

  async function producto(c) {
    let j = null;
    try { j = await pedir(`https://api.upcitemdb.com/prod/trial/lookup?upc=${c}`, 'UPCitemdb'); } catch (e) {
      if (!navigator.onLine) throw e;
      if (Sync.lista()) { try { j = (await Sync.llamar({ accion: 'buscarCodigo', codigo: c })).datos; } catch (e2) { if (!/límite/.test(e2.message)) throw new Red(e2.message); } } // su límite gratuito lo comparte mucha gente: no se insiste
    }
    const x = j && Array.isArray(j.items) && j.items[0]; if (!x || !s(x.title)) return { l: [], duda: false };
    return { l: [{ src: 'UPCitemdb', nombre: s(x.title), autor: '', editorial: s(x.brand, 120), pub: '', pags: 0, genero: '', edic: '', ...M.leerMedidas(x.dimension), fotos: (Array.isArray(x.images) ? x.images : []).slice(0, 4).map(https).filter(Boolean) }], duda: false };
  }
  async function revista(c) {
    if (!M.issn(c)) return { l: [], duda: false };
    const l = (await bne({ issn: M.issn(c) })).slice(0, 1).map((e) => ({ ...e, autor: '', pub: '', pags: 0, edic: '', genero: '' }));
    return { l, duda: false };
  }
  // tipo: el de la ficha, porque el código de un juego no dice si es de mesa o de consola
  async function buscar(c, tipo) {
    if (M.esLibro(c)) return ediciones(c);
    if (tipo === 'revista' || M.esRevista(c)) return revista(c);
    if (DB.tipo(tipo).v === 'jugar') {
      if (!Sync.lista()) throw new Red('Para buscar juegos de mesa hay que conectar la hoja de Google');
      const r = await juegos(c); if (r.l.length) { if (!r.duda) r.l[0] = await conBgg(r.l[0]); return r; }
    }
    return producto(c);
  }

  async function bajarFoto(u) {
    try {
      const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }), b = r.ok ? await r.blob() : null;
      if (b && /^image\//.test(b.type) && b.size > 900 && b.size < 25e6) return b;
    } catch (e) { /* la web no deja: se prueba con el script */ }
    if (!Sync.lista()) return null;
    try { const j = await Sync.llamar({ accion: 'leerFoto', url: u }); return j.datos ? Sync.de64(j.datos) : null; } catch (e) { return null; }
  }

  /* ---------- por el título, para lo que se añade a mano ---------- */
  const claro = (x) => M.plano(x).replace(/[^a-z0-9]+/g, ' ').trim();
  // Cuánto se parece un título a lo escrito: 0 si no tiene que ver
  function cerca(q, ...ts) {
    const pal = q.split(' ').filter((x) => x.length > 2 || /\d/.test(x)), l = pal.length ? pal : q.split(' ');
    return Math.max(...ts.filter(Boolean).map((t) => { const n = claro(t), y = ` ${n}`, h = l.filter((x) => y.includes(` ${x}`)).length; return n === q ? 6 : n.startsWith(q) ? 4 : h === l.length ? 3 : h * 2 >= l.length ? 1 : 0; }), 0);
  }
  const fuente = (d) => { const v = DB.tipo(d.tipo).v; return v === 'leer' && d.tipo !== 'revista' ? 'libros' : v === 'jugar' ? 'mesa' : v === 'pasar' ? 'video' : ''; };
  async function librosPor(t, autor) {
    const q = t.replace(/"/g, ''), a = M.primero(autor).replace(/"/g, ''), p = { maxResults: '30', printType: 'books' }, n = claro(t);
    const g = async () => { let j = await gb('', { q: `intitle:"${q}"${a ? ` inauthor:"${a}"` : ''}`, ...p }); if (!j || !(j.items || []).length) j = await gb('', { q: `${q} ${a}`.trim(), ...p }); return ((j && j.items) || []).filter((i) => i && i.volumeInfo && s(i.volumeInfo.title)).map((i) => ({ ...deGoogle(i.volumeInfo, ''), gid: s(i.id, 60), es: ['es', 'ca'].includes(i.volumeInfo.language) })); };
    const r = await Promise.allSettled([g(), bne({ titulo: q, ...(a ? { autor: M.apellido(a) } : {}) })]), [lg, lb] = r.map((x) => (x.status === 'fulfilled' ? x.value : []));
    if (!lg.length && !lb.length) { const m = r.find((x) => x.status === 'rejected'); if (m) throw m.reason; }
    const porIsbn = new Map(lg.filter((e) => e.isbn).map((e) => [M.codigo(e.isbn), e])), usados = new Set();
    const b = lb.map((e) => { const y = e.isbn && porIsbn.get(M.codigo(e.isbn)); if (!y) return { ...e, es: true }; usados.add(y); return { ...e, es: true, gid: y.gid, fotos: y.fotos, autor: e.autor || y.autor, genero: e.genero || y.genero }; });
    const l = [...b, ...lg.filter((e) => !usados.has(e))].map((e, i) => ({ e, p: cerca(n, e.nombre, e.nombre.split(/[.:(]/)[0]), i })).filter((x) => x.p).map((x) => ({ ...x, p: x.p + (x.e.es ? 1.5 : 0) + (x.e.fotos.length ? 1.2 : 0) + (x.e.autor ? 1 : 0) + (x.e.pags ? 0.4 : 0) - x.i / 40 })).sort((x, y) => y.p - x.p);
    const v = new Set(); return l.map((x) => x.e).filter((e) => { const k = `${claro(e.nombre)}|${claveEd(e)}`; return !v.has(k) && v.add(k); });
  }
  /* Wikipedia y Wikidata, sin clave. En español se busca; las portadas están en la inglesa */
  const wiki = (donde, p) => pedir(`https://${donde}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...p })}`, 'Wikipedia');
  const quitaPar = (x) => s(x).replace(/\s*\([^)]*\)$/, '');
  const FICHA = { video: ['Infobox video game', 'Ficha de videojuego'], mesa: ['Infobox game', 'Ficha de juego'] };
  async function wikiPor(t, f) {
    const q = t.replace(/["():*?~\\/|-]+/g, ' ').trim(), n = claro(t), im = { prop: 'pageimages|pageprops', ppprop: 'wikibase_item', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any' };
    const busca = (idioma, ficha) => wiki(`${idioma}.wikipedia.org`, { action: 'query', generator: 'search', gsrlimit: '8', gsrsearch: `${q} hastemplate:"${ficha}"`, ...im, ...(idioma === 'es' ? { prop: 'pageprops' } : {}) }).then((j) => ((j && j.query && j.query.pages) || []).filter((x) => x && x.title && x.pageprops && /^Q\d+$/.test(x.pageprops.wikibase_item)).sort((a, b) => a.index - b.index));
    const r = await Promise.allSettled([busca('es', FICHA[f][1]), busca('en', FICHA[f][0])]); if (r.every((x) => x.status === 'rejected')) throw r[0].reason;
    const m = new Map(); r.forEach((x) => { if (x.status === 'fulfilled') x.value.forEach((y) => { const k = y.pageprops.wikibase_item, a = m.get(k) || { id: k, ts: [], i: y.index }; a.ts.push(quitaPar(y.title)); if (y.thumbnail) a.foto = y.thumbnail; m.set(k, a); }); });
    let l = [...m.values()].map((x) => ({ ...x, p: cerca(n, ...x.ts) })).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, 8); if (!l.length) return [];
    const ent = ((await wiki('www.wikidata.org', { action: 'wbgetentities', ids: l.map((x) => x.id).join('|'), props: 'labels|claims|sitelinks', languages: 'es|en|mul', sitefilter: 'enwiki' })) || {}).entities || {};
    const val = (e, p) => ((e.claims && Array.isArray(e.claims[p]) ? e.claims[p] : []).filter((c) => c && c.rank !== 'deprecated').map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value).filter(Boolean)), ids = (e, ...ps) => { for (const p of ps) { const v = val(e, p).map((x) => x.id).filter((x) => /^Q\d+$/.test(x)); if (v.length) return v; } return []; };
    const nom = (e) => { const k = (e && e.labels) || {}; return s(((k.es || k.mul || k.en) || {}).value); };
    l = l.map((x) => { const e = ent[x.id] || {}, et = (e.labels && Object.values(e.labels).map((y) => y && y.value)) || []; return { ...x, e, p: cerca(n, ...x.ts, ...et), quien: ids(e, ...(f === 'video' ? ['P178'] : ['P287', 'P50', 'P170'])).slice(0, 3), casa: ids(e, 'P123').slice(0, 1), gen: ids(e, 'P136').slice(0, 1), anio: val(e, 'P577').map((y) => (/^\+(\d{4})/.exec(y.time || '') || [])[1]).filter(Boolean).sort()[0] || '' }; }).filter((x) => x.p).sort((a, b) => b.p - a.p || a.i - b.i);
    if (!l.length) return [];
    const faltan = l.filter((x) => !x.foto && x.e.sitelinks && x.e.sitelinks.enwiki), todos = [...new Set(l.flatMap((x) => [...x.quien, ...x.casa, ...x.gen]))].slice(0, 50), et = {};
    await Promise.allSettled([
      todos.length && wiki('www.wikidata.org', { action: 'wbgetentities', ids: todos.join('|'), props: 'labels', languages: 'es|en|mul' }).then((j) => Object.assign(et, (j && j.entities) || {})),
      faltan.length && wiki('en.wikipedia.org', { action: 'query', titles: faltan.map((x) => x.e.sitelinks.enwiki.title).join('|'), ...im }).then((j) => ((j && j.query && j.query.pages) || []).forEach((y) => { const x = faltan.find((z) => y.pageprops && z.id === y.pageprops.wikibase_item); if (x && y.thumbnail) x.foto = y.thumbnail; })),
    ]);
    const txt = (v) => v.map((k) => nom(et[k])).filter(Boolean).join(', ');
    return l.map((x) => {
      const g = txt(x.gen).replace(/^(?:video)?juegos?(?: de mesa)?(?: del? )?/i, '').trim(), u = x.foto && x.foto.width <= x.foto.height * 1.5 ? https(s(x.foto.source, 1000).split('?')[0]) : ''; // lo muy apaisado es un logotipo
      return { src: 'Wikipedia', nombre: quitaPar(nom(x.e) || x.ts[0]), autor: txt(x.quien).slice(0, 200), editorial: txt(x.casa).slice(0, 120), pub: x.anio, pags: 0, genero: (g ? g[0].toUpperCase() + g.slice(1) : '').slice(0, 60), edic: '', isbn: '', alto: 0, ancho: 0, grosor: 0, fotos: u && !/\.svg/i.test(u) ? [u] : [] };
    });
  }
  async function bggPor(t) {
    const doc = new DOMParser().parseFromString((await conRed(Sync.llamar({ accion: 'bgg', token: DB.ajustes().claveBgg, buscar: t }))).xml, 'text/xml'), n = claro(t), m = new Map();
    for (const x of doc.querySelectorAll('items > item')) { const g = (k) => { const y = x.querySelector(k); return y ? y.getAttribute('value') : ''; }, id = Number(x.getAttribute('id')), nombre = s(g('name')); if (!(id > 0) || !nombre || m.has(id)) continue; m.set(id, { p: cerca(n, nombre), src: 'BoardGameGeek', nombre, autor: '', editorial: '', pub: fecha(g('yearpublished')), pags: 0, genero: '', edic: '', isbn: '', bgg: id, fotos: [] }); }
    return [...m.values()].filter((x) => x.p).sort((a, b) => b.p - a.p || a.nombre.length - b.nombre.length);
  }
  async function porTitulo(d) {
    const t = s(d.nombre), f = fuente(d); if (!t || !f) return []; let l = [];
    if (f === 'libros') l = await librosPor(t, d.autor || '');
    else { if (f === 'mesa' && DB.ajustes().claveBgg && Sync.lista()) l = await bggPor(t).catch(() => []); if (!l.length) l = await wikiPor(t, f); }
    return l.slice(0, 15);
  }
  // Lo que falta del resultado elegido: medidas de Google, portada de otra fuente o la ficha de BoardGameGeek
  async function detalle(e) {
    if (e.bgg) return conBgg(e);
    if (e.gid && e.src === 'Google Books') { const y = await gb('/' + encodeURIComponent(e.gid), {}).catch(() => null); if (y && y.volumeInfo) { const z = deGoogle(y.volumeInfo, ''); e = { ...e, ...Object.fromEntries(Object.entries(z).filter(([k, v]) => (Array.isArray(v) ? v.length : v) && k !== 'nombre')) }; } }
    const c = M.codigo(e.isbn); if (!e.fotos.length && M.esLibro(c)) { const r = await Promise.allSettled([google(c), openLibrary(c)]), x = r.flatMap((y) => (y.status === 'fulfilled' ? y.value : [])).find((y) => y.exacta && y.fotos.length); if (x) e = { ...e, fotos: x.fotos }; }
    return e;
  }

  // Rellena solo lo que está vacío
  async function completar(d, r) {
    const n = {}, no = d.man || []; // lo que hayáis vaciado a mano se queda vacío
    for (const k of ['nombre', 'autor', 'editorial', 'pub', 'genero', 'edic', 'bgg']) if (r[k] && !d[k] && !no.includes(k)) n[k] = r[k];
    if (r.pags > 0 && !d.pags && !no.includes('pags')) n.pags = Math.min(99999, Math.round(r.pags));
    if (r.genero === 'Cómic' && d.tipo === 'libro' && DB.ajustes().tipos.some((t) => t.id === 'comic')) n.tipo = 'comic';
    if (d.fmt !== 'd') {
      const caja = DB.plat(d); // la caja de la plataforma es más fiable que las medidas del catálogo
      if (!caja && r.alto && (!d.alto || d.estA)) { n.alto = r.alto; n.estA = false; n.ancho = r.ancho || (d.alto && d.ancho ? M.medida(r.alto * d.ancho / d.alto) : 0); }
      if (!caja && r.grosor && (!d.grosor || d.estG)) { n.grosor = r.grosor; n.estG = false; }
      Object.assign(n, DB.estimar({ ...d, ...n, estA: n.alto ? false : d.estA, estG: n.grosor ? false : d.estG }));
    }
    if (!d.foto && !no.includes('foto')) for (const u of (r.fotos || []).slice(0, 3)) {
      const b = await bajarFoto(u); if (!b) continue;
      try { n.foto = await DB.ponerFoto(b); break; } catch (e) { /* no era una imagen */ }
    }
    if (n.foto && !d.colorM) n.color = await DB.colorDe(n.foto).catch(() => '');
    if (Object.keys(n).length && r.src) { n.src = r.src; n.srcF = M.hoy(); }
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
          const x = await buscar(r.d.codigo, r.d.tipo), y = DB.uno(id);
          if (x.l.length && y) {
            const n = x.lejos ? {} : await completar(y.d, x.l[0]); if (x.duda) n.duda = true; if (!y.d.man) n.man = M.corregidos(y);
            const z = DB.uno(id); if (z) { for (const k of Object.keys(n)) if (z.t[k] > y.mod) delete n[k]; await DB.cambiar(id, 'objeto', n); }
            if (x.falta && !(z && z.d.foto)) { estado.set(id, 'Falta la portada: Google Books no contesta. Se volverá a intentar'); alPintar(); continue; }
            estado.delete(id);
          } else if (y && y.d.nombre) estado.delete(id); else estado.set(id, 'No aparece en los catálogos');
          quita(id);
        } catch (e) { if (!(e instanceof Red)) quita(id); estado.set(id, e.message); }
        alPintar();
      }
    } finally { andando = false; alPintar(); }
    if (navigator.onLine && L.cola.some((id) => !estado.has(id) || estado.get(id) === '')) vaciar(); // han entrado más mientras tanto
  }

  /* Elegir una edición o un juego: cambia los datos del catálogo; lo vuestro (leído, préstamos, notas, sitio) no se toca */
  // todo: cambia también lo que habíais corregido a mano
  async function elegir(id, e, todo) {
    if (e.bgg) e = await conBgg(e);
    const r = DB.uno(id); if (!r) return; const d = r.d, mano = todo ? [] : M.corregidos(r), n = { duda: false, man: mano, src: e.src || '', srcF: M.hoy() }, toca = (k) => !mano.includes(k);
    for (const k of ['nombre', 'autor', 'editorial', 'pub', 'genero', 'edic', 'bgg']) if (e[k] && toca(k)) n[k] = e[k];
    if (!e.bgg) for (const k of ['edic', 'pub', 'pags']) if (!e[k] && d[k] && toca(k)) n[k] = k === 'pags' ? 0 : ''; // era de otra edición
    if (e.pags && toca('pags')) n.pags = e.pags;
    if (d.fmt !== 'd') {
      const ea = e.alto && toca('alto'), eg = e.grosor && toca('grosor');
      if (ea) Object.assign(n, { alto: e.alto, ancho: e.ancho || (d.alto && d.ancho ? M.medida(e.alto * d.ancho / d.alto) : 0), estA: false });
      if (eg) Object.assign(n, { grosor: e.grosor, estG: false }); else if (!e.bgg && d.grosor && !d.estG && toca('grosor')) n.estG = true;
      Object.assign(n, DB.estimar({ ...d, ...n })); if (ea) n.estA = false; if (eg) n.estG = false;
    }
    if (toca('foto') && e.fotos && e.fotos.length && (!d.foto || !e.exacta || e.bgg)) for (const u of e.fotos.slice(0, 3)) { const b = await bajarFoto(u); if (!b) continue; try { n.foto = await DB.ponerFoto(b); break; } catch (err) { /* no era una imagen */ } }
    if (n.foto && !d.colorM && !d.lomo) n.color = await DB.colorDe(n.foto).catch(() => d.color || '');
    quita(id); estado.delete(id); await DB.cambiar(id, 'objeto', n);
  }

  /* Repaso de los libros de la versión 1. No cambia lo escrito a mano: solo corrige el género que puso la app
     (se guardó a la vez que el título), completa huecos y marca las ediciones dudosas */
  async function repasar() {
    if (revisando || !navigator.onLine) return; revisando = true; let fallos = 0;
    try {
      while (L.rev.length && fallos < 3 && navigator.onLine) {
        const id = L.rev[0], r = DB.uno(id); let sigue = true;
        if (r && M.esLibro(r.d.codigo)) {
          try {
            const x = await ediciones(r.d.codigo), y = DB.uno(id), e = x.l[0];
            if (y && e) {
              const d = y.d, n = x.lejos ? {} : await completar(d, e), auto = !M.corregido(y, 'genero'), pagM = M.corregido(y, 'pags'), pubM = M.corregido(y, 'pub'); if (!d.man) n.man = M.corregidos(y);
              if (auto && d.genero && !x.lejos && (e.genero || d.genero === 'Ensayo')) n.genero = e.genero;
              if (x.duda || (!pagM && d.pags && e.pags && Math.abs(d.pags - e.pags) > 12) || (!pubM && d.pub && e.pub && d.pub.slice(0, 4) !== e.pub.slice(0, 4)) || (d.nombre && !parecido(d.nombre, e.nombre))) n.duda = true;
              await DB.cambiar(id, 'objeto', n);
            }
            fallos = 0;
          } catch (e) { fallos++; sigue = false; estadoRev = e.message; }
        }
        if (sigue) { L.rev = L.rev.filter((z) => z !== id); DB.guardarLocal(); estadoRev = ''; }
        alPintar(); await new Promise((ok) => setTimeout(ok, sigue ? 400 : 3000));
      }
    } finally { revisando = false; alPintar(); }
  }
  // Las novedades tardan en llegar a los catálogos: lo que sigue sin título se vuelve a buscar una vez por semana
  const SEMANA = 7 * 864e5;
  function reintentar() {
    const pasado = Date.now() - L.reint; if (!navigator.onLine || (pasado >= 0 && pasado < SEMANA)) return;
    L.reint = Date.now(); const l = DB.biblioteca().filter((r) => !r.d.nombre && r.d.codigo && r.d.tipo !== 'revista' && !L.cola.includes(r.id)).map((r) => r.id);
    L.cola.push(...l); DB.guardarLocal(); if (l.length) vaciar();
  }
  // Portadas posibles: las de su código y las de otras ediciones
  async function portadas(d) {
    let l = [], error = '';
    try { const c = M.codigo(d.codigo); if (DB.tipo(d.tipo).v === 'jugar') { if (c) l = (await juegos(c)).caras; } else { if (M.esLibro(c)) l = (await ediciones(c)).caras || []; } } catch (e) { error = e.message; }
    if (DB.tipo(d.tipo).v === 'leer' && d.tipo !== 'revista' && d.nombre) try { l = [...l, ...(await otrasEdiciones(d)).filter((e) => e.fotos.length).map((e) => ({ src: [e.editorial, e.pub.slice(0, 4)].filter(Boolean).join(', '), fotos: e.fotos }))]; } catch (e) { error = error || e.message; }
    const v = new Set(); l = l.filter((x) => { const k = x.fotos[x.fotos.length - 1]; return !v.has(k) && v.add(k); }).slice(0, 24);
    if (!l.length && error) throw new Error(error); return l;
  }
  let estadoRev = '';
  return { fuente, porTitulo, detalle, reintentar, portadas, encolar, vaciar, buscar, completar, bajarFoto, ediciones, otrasEdiciones, juegos, elegir, repasar, estado, quita, get revisando() { return revisando; }, get estadoRev() { return estadoRev; }, buscando: (id) => L.cola.includes(id) && estado.get(id) === '', set alPintar(f) { alPintar = f; } };
})();
