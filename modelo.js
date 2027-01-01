'use strict';
/* Alejandría · saneado de datos, códigos de barras, colores, medidas, orden, grupos y métricas */
const M = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Empieza por letra para que la hoja no lo tome por un número
  const nuevoId = () => 'x' + Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('') + Date.now().toString(36);
  const ID = { test: (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) };

  /* ---------- tipos: cada uno con su verbo ---------- */
  const VERBOS = {
    leer: { n: 'Se lee', est: ['Pendiente', 'Leyendo', 'Leído', 'Abandonado'], icos: ['bookmark-simple', 'book-open', 'check-circle', 'x-circle'], hecho: 'leídos', ico: 'book-open' },
    jugar: { n: 'Se juega', est: ['Sin jugar', '', 'Jugado'], icos: ['bookmark-simple', '', 'check-circle'], hecho: 'jugados', ico: 'dice-five' },
    pasar: { n: 'Se pasa', est: ['Pendiente', 'Jugado', 'Pasado', 'Abandonado'], icos: ['bookmark-simple', 'game-controller', 'trophy', 'x-circle'], hecho: 'pasados', ico: 'game-controller' },
    ver: { n: 'Se ve', est: ['Pendiente', 'Viendo', 'Visto', 'Abandonado'], icos: ['bookmark-simple', 'eye', 'check-circle', 'x-circle'], hecho: 'vistos', ico: 'film-slate' },
    usar: { n: 'Otro', est: ['Pendiente', '', 'Hecho'], icos: ['bookmark-simple', '', 'check-circle'], hecho: 'hechos', ico: 'package' },
  };
  const TIPOS = [
    { id: 'libro', n: 'Libros', v: 'leer' }, { id: 'comic', n: 'Cómics', v: 'leer' }, { id: 'revista', n: 'Revistas', v: 'leer' }, { id: 'mesa', n: 'Juegos de mesa', v: 'jugar' },
    { id: 'video', n: 'Videojuegos', v: 'pasar' }, { id: 'otro', n: 'Otros', v: 'usar' },
  ];
  // Tamaños habituales en cm: [nombre, alto, ancho, grosor si no se sabe]
  const FORMATOS = {
    leer: [['Bolsillo', 19, 12.5, 2], ['Rústica', 21, 14, 2], ['Rústica grande', 23, 15, 2.5], ['Tapa dura', 24, 16, 3], ['Cómic', 26, 17, 1.5], ['Álbum', 30, 22, 1.2], ['Revista', 28, 21, 0.5]],
    jugar: [['Caja grande', 30, 30, 7], ['Caja mediana', 27, 19, 6], ['Caja cuadrada', 20, 20, 5], ['Caja pequeña', 13, 10, 3.5]],
    pasar: [['PlayStation y Xbox', 17, 13.5, 1.4], ['Switch', 17, 10.5, 1.1], ['Caja de DVD', 19, 13.5, 1.4], ['Nintendo DS y 3DS', 12.5, 13.7, 1.5]],
    ver: [['DVD', 19, 13.5, 1.4], ['Blu-ray', 17, 13.5, 1.2]],
    usar: [['Pequeño', 15, 10, 2], ['Mediano', 22, 15, 4], ['Grande', 30, 25, 8]],
  };
  // Plataformas de los videojuegos: f, puede ser físico (con el tamaño de su caja, en cm); d, puede ser digital
  const PLATS = [{ id: 'switch', n: 'Switch', f: true, d: true, alto: 17, ancho: 10.5, grosor: 1.1 }, { id: 'ps4', n: 'PlayStation 4', f: true, d: true, alto: 17, ancho: 13.5, grosor: 1.4 }, { id: 'pc', n: 'PC', f: false, d: true, alto: 0, ancho: 0, grosor: 0 }];
  const PORDEF = { leer: 1, jugar: 0, pasar: 0, ver: 0, usar: 1 };

  /* ---------- saneado: todo lo que llega de la hoja, de internet, de una copia o del almacén ---------- */
  const txt = (n) => (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : '');
  const ent = (min, max, def) => (v) => (Number.isInteger(v) && v >= min && v <= max ? v : def);
  const medida = (v) => (typeof v === 'number' && isFinite(v) && v > 0 && v <= 200 ? Math.round(v * 10) / 10 : 0);
  const idf = (v) => (typeof v === 'string' && ID.test(v) ? v : '');
  const si = (v) => v === true;
  const fechaVale = (v) => { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false; const f = new Date(v + 'T12:00:00Z'); return !isNaN(f) && f.toISOString().slice(0, 10) === v; };
  const fecha = (v) => (fechaVale(v) ? v : '');
  const pub = (v) => (typeof v === 'string' && (/^\d{4}$/.test(v) || (/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) || fechaVale(v)) ? v : '');
  const color = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '');
  const tipos = (v) => {
    const vistos = new Set();
    return (Array.isArray(v) ? v : []).filter((t) => t && ID.test(t.id) && typeof t.n === 'string' && t.n.trim() && Object.hasOwn(VERBOS, t.v) && !vistos.has(t.id) && vistos.add(t.id)).slice(0, 30).map((t) => ({ id: t.id, n: t.n.trim().slice(0, 40), v: t.v }));
  };
  const plats = (v) => {
    const vistos = new Set();
    return (Array.isArray(v) ? v : []).filter((p) => p && ID.test(p.id) && typeof p.n === 'string' && p.n.trim() && !vistos.has(p.id) && vistos.add(p.id)).slice(0, 30)
      .map((p) => { const m = [p.alto, p.ancho, p.grosor].map(medida), f = p.f === true && m.every(Boolean); return { id: p.id, n: p.n.trim().slice(0, 30), f, d: p.d === true || !f, alto: f ? m[0] : 0, ancho: f ? m[1] : 0, grosor: f ? m[2] : 0 }; });
  };
  // Campos del catálogo que puede corregir una persona
  const CORR = { nombre: 'título', autor: 'autor', editorial: 'editorial', genero: 'género', pub: 'publicación', pags: 'páginas', edic: 'edición', alto: 'medidas', grosor: 'grosor', foto: 'portada' };
  const man = (v) => [...new Set((Array.isArray(v) ? v : []).filter((k) => typeof k === 'string' && Object.hasOwn(CORR, k)))];
  const ESQ = {
    objeto: { nombre: txt(200), tipo: (v) => idf(v) || 'otro', fmt: (v) => (v === 'd' ? 'd' : 'f'), plat: idf, autor: txt(200), orden: txt(120), editorial: txt(120), genero: txt(60), pub, adq: fecha, codigo: (v) => (/^\d{8,14}$/.test(v) ? String(v) : ''), pags: ent(0, 99999, 0),
      alto: medida, ancho: medida, grosor: medida, estA: si, estG: si, color, colorM: si, foto: idf, lomo: idf, donde: txt(80), notas: txt(3000), l1: ent(0, 4, 0), l2: ent(0, 4, 0), f1: pub, f2: pub, n1: ent(0, 5, 0), n2: ent(0, 5, 0), man, src: txt(40), srcF: fecha, ajeno: si, duda: si, num: txt(40), edic: txt(60), bgg: ent(0, 99999999, 0) },
    prestamo: { de: idf, quien: txt(80), desde: fecha, prev: fecha, hasta: fecha, entra: si },
    ajustes: { p1: txt(30), p2: txt(30), tipos, plats, claveLibros: (v) => (typeof v === 'string' && /^[\w-]{20,80}$/.test(v) ? v : ''), claveBgg: (v) => (typeof v === 'string' && /^[\w.-]{16,200}$/.test(v) ? v : '') },
  };
  const copia = (x) => (x && /^alejandria-\d{4}-\d\d-\d\d-\d{1,6}-fichas\.json$/.test(x.nombre) ? { nombre: x.nombre, fecha: x.nombre.slice(11, 21), fichas: Number(x.nombre.split('-')[4]) } : null);
  function limpiar(x) {
    if (!x || typeof x !== 'object' || !ID.test(x.id) || !Object.hasOwn(ESQ, x.col) || !x.d || typeof x.d !== 'object') return null;
    const e = ESQ[x.col], d = {}, t = {}, tt = x.t && typeof x.t === 'object' ? x.t : {}, tope = Date.now() + 864e5;
    for (const k of [...Object.keys(e), 'borrado']) {
      if (!Object.hasOwn(x.d, k)) continue;
      d[k] = k === 'borrado' ? x.d[k] === true : e[k](x.d[k]);
      t[k] = Number.isFinite(tt[k]) && tt[k] > 0 && tt[k] < tope ? tt[k] : 0;
    }
    return { id: x.id, col: x.col, creado: Number.isFinite(x.creado) && x.creado > 0 ? x.creado : 0, d, t, pend: x.pend === true, mod: Number.isFinite(x.mod) ? x.mod : 0 };
  }

  /* ---------- códigos de barras ---------- */
  const control = (s) => { let n = 0; for (let i = s.length - 2, p = 3; i >= 0; i--, p = 4 - p) n += Number(s[i]) * p; return (10 - (n % 10)) % 10 === Number(s[s.length - 1]); };
  // Devuelve el código de 13 (u 8) cifras, o '' si no es válido. Entiende ISBN de 10, UPC y el añadido del precio
  function codigo(s) {
    s = String(s || '').toUpperCase().replace(/[\s-]/g, '');
    if (/^\d{9}[\dX]$/.test(s)) {
      const n = [...s].reduce((a, c, i) => a + (c === 'X' ? 10 : Number(c)) * (10 - i), 0);
      if (n % 11 === 0) { const b = '978' + s.slice(0, 9); for (let i = 0; i < 10; i++) if (control(b + i)) return b + i; }
      return '';
    }
    if (!/^\d+$/.test(s)) return '';
    if (s.length === 12 && control(s)) return '0' + s;
    if (s.length === 8 && control(s)) return s;
    if ([15, 18].includes(s.length)) s = s.slice(0, 13);
    return s.length === 13 && control(s) ? s : '';
  }
  // Las dos o cinco cifras de más de las revistas y de algunos libros
  const anadido = (s) => { s = String(s || '').replace(/\D/g, ''); return [15, 18].includes(s.length) ? s.slice(13) : ''; };
  // 977 son publicaciones periódicas; 8413042 es de SGEL, que distribuye revistas en España
  const esRevista = (c) => /^(977\d{10}|8413042\d{6})$/.test(c);
  const issn = (c) => { if (!/^977\d{10}$/.test(c)) return ''; const s = c.slice(3, 10), r = (11 - ([...s].reduce((a, x, i) => a + Number(x) * (8 - i), 0) % 11)) % 11; return `${s.slice(0, 4)}-${s.slice(4)}${r === 10 ? 'X' : r}`; };
  const isbn10 = (c) => { if (!/^978\d{10}$/.test(c)) return ''; const s = c.slice(3, 12), r = (11 - ([...s].reduce((a, x, i) => a + Number(x) * (10 - i), 0) % 11)) % 11; return s + (r === 10 ? 'X' : r); };
  const esLibro = (c) => /^(978|979(?!0))\d{10}$/.test(c);

  /* ---------- colores ---------- */
  const FAMILIAS = [['Rojo', '#a8322a'], ['Naranja', '#d9762b'], ['Amarillo', '#e2b93b'], ['Verde', '#4f7d4a'], ['Turquesa', '#2f8f8c'], ['Azul', '#2f5d94'], ['Morado', '#6b4a8c'], ['Rosa', '#d1839b'], ['Marrón', '#7a5236'], ['Blanco', '#f1ede4'], ['Gris', '#8c8c88'], ['Negro', '#22201f'], ['Sin color', '']];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (r, g, b) => '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  function hsl(h) {
    const [r, g, b] = rgb(h).map((x) => x / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), l = (a + z) / 2, c = a - z;
    const t = !c ? 0 : a === r ? ((g - b) / c + 6) % 6 : a === g ? (b - r) / c + 2 : (r - g) / c + 4;
    return { h: t * 60, s: c ? c / (1 - Math.abs(2 * l - 1)) : 0, l, c };
  }
  function familia(h) {
    if (!h) return 12;
    const x = hsl(h);
    if (x.l < 0.13 || (x.l < 0.2 && x.c < 0.12)) return 11;
    if (x.l > 0.84 && x.c < 0.2) return 9;
    if (x.c < 0.09) return x.l > 0.78 ? 9 : 10;
    if ((x.h >= 12 && x.h < 50) && x.l < 0.42 && x.c < 0.5) return 8;
    if (x.h < 14 || x.h >= 345) return x.l > 0.62 ? 7 : 0;
    if (x.h < 40) return 1;
    if (x.h < 68) return 2;
    if (x.h < 160) return 3;
    if (x.h < 195) return 4;
    if (x.h < 255) return 5;
    if (x.h < 300) return 6;
    return 7;
  }
  const lum = (h) => { const [r, g, b] = rgb(h).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const sobre = (h) => (lum(h) > 0.2 ? '#15171a' : '#f7f1e7'); // el que más contrasta de los dos
  // Color dominante: gana el más repetido, con ventaja para los vivos y para el borde del lomo (la izquierda de la portada)
  function dominante(px, w, h) {
    const cubos = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2], c = Math.max(r, g, b) - Math.min(r, g, b);
      const k = (r >> 5) << 6 | (g >> 5) << 3 | b >> 5, p = (x < w * 0.12 ? 3 : 1) * (1 + c / 200);
      const q = cubos.get(k) || [0, 0, 0, 0]; q[0] += p; q[1] += r * p; q[2] += g * p; q[3] += b * p; cubos.set(k, q);
    }
    const m = [...cubos.values()].sort((a, b) => b[0] - a[0])[0];
    return m ? hex(m[1] / m[0], m[2] / m[0], m[3] / m[0]) : '';
  }

  /* ---------- medidas ---------- */
  const grosorDe = (pags) => Math.max(0.4, Math.round((pags * 0.0062 + 0.15) * 10) / 10); // unas 300 páginas, 2 cm
  // Rellena lo que falte con tamaños habituales y lo deja marcado como estimado
  // En los videojuegos manda la caja de su plataforma, también si cambia lo ya estimado
  function estimar(d, verbo, p) {
    if (p && p.f && d.fmt !== 'd') {
      const r = {}; if (!d.alto || d.estA) Object.assign(r, { alto: p.alto, ancho: p.ancho, estA: true }); else if (!d.ancho) r.ancho = Math.round(d.alto * p.ancho / p.alto * 10) / 10;
      if (!d.grosor || d.estG) Object.assign(r, { grosor: p.grosor, estG: true }); return r;
    }
    const f = d.tipo === 'revista' && verbo === 'leer' ? FORMATOS.leer[6] : FORMATOS[verbo][PORDEF[verbo]], r = {};
    if (d.fmt === 'd') return r;
    if (!d.alto || d.estA) { if (!d.alto) r.alto = f[1]; r.estA = true; }
    if (!d.ancho) r.ancho = Math.round((d.alto || f[1]) * f[2] / f[1] * 10) / 10;
    if (!d.grosor || d.estG) { r.grosor = verbo === 'leer' && d.pags ? grosorDe(d.pags) : d.grosor || f[3]; r.estG = true; }
    return r;
  }
  // «20 x 13.5 x 2 centimeters», «8.0 x 5.3 x 0.9 inches»: la mayor es el alto y la menor, el grosor
  function leerMedidas(s) {
    const t = String(s || '').toLowerCase(), n = (t.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(',', '.')));
    const k = /inch|\bin\b|"/.test(t) ? 2.54 : /milli|\bmm\b/.test(t) ? 0.1 : /centi|\bcm\b/.test(t) ? 1 : 0;
    if (!k || n.length < 2 || n.length > 3) return {};
    const l = n.map((x) => x * k).sort((a, b) => b - a), v = (x) => (x >= 0.2 && x <= 80 ? medida(x) : 0);
    return { alto: v(l[0]), ancho: v(l[1]), grosor: v(l[2] || 0) };
  }

  /* ---------- textos ---------- */
  const num = (n, dec) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: dec == null ? 1 : dec, useGrouping: 'always' });
  const hoy = () => { const f = new Date(); return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`; };
  const fechaTxt = (s) => String(s || '').split('-').reverse().join('/');
  const dias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  function hace(f) { const n = dias(f, hoy()); if (n <= 0) return n ? `desde el ${fechaTxt(f)}` : 'desde hoy'; if (n === 1) return 'desde ayer'; if (n < 60) return `hace ${n} días`; if (n < 365) return `hace ${Math.round(n / 30.4)} meses`; const a = Math.floor(n / 365); return a === 1 ? 'hace un año' : `hace ${a} años`; }
  const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

  /* ---------- orden ---------- */
  const sinArt = (s) => plano(s).replace(/^[^a-z0-9]+/, '').replace(/^(?:el|la|los|las|lo|un|una|unos|unas|els|les|the|a|an|le)\s+(?=\S)|^l['’]/, '');
  const DOBLES = new Set(['maria', 'jose', 'luis', 'carlos', 'antonio', 'manuel', 'angel', 'miguel', 'jesus', 'pablo', 'ramon', 'isabel', 'teresa', 'luisa', 'jean', 'paul', 'marie', 'claude', 'francisco', 'ignacio', 'javier', 'rosa', 'pedro', 'fernando', 'alberto', 'eduardo']);
  const primero = (a) => String(a || '').split(/\s*[,;]\s*/)[0].trim();
  // Apellido por el que se ordena: «Gabriel García Márquez» → «García Márquez»
  function apellido(a) {
    const p = primero(a).split(/\s+/).filter((x) => !/^\p{Lu}\.?(?:\p{Lu}\.?)*$/u.test(x) || x.length > 4);
    if (p.length < 2) return p.join(' ');
    if (p.length === 2) return p[1];
    return p.slice(DOBLES.has(plano(p[1])) ? 2 : 1).join(' ');
  }
  const claveAutor = (d) => plano(d.orden || apellido(d.autor));
  const cmp = new Intl.Collator('es', { numeric: true, sensitivity: 'base' }).compare;
  const titulo = (d) => (d.nombre && d.num ? `${d.nombre} ${/^\d+$/.test(d.num) ? 'n.º ' : '· '}${d.num}` : d.nombre) || (d.codigo ? `Código ${d.codigo}` : 'Sin título');
  const BANDAS = [[0, 15, 'Menos de 15 cm'], [15, 20, 'De 15 a 20 cm'], [20, 22, 'De 20 a 22 cm'], [22, 25, 'De 22 a 25 cm'], [25, 30, 'De 25 a 30 cm'], [30, 999, '30 cm o más']];

  const ORDENES = [['genero', 'Género'], ['nombre', 'Nombre'], ['autor', 'Autor'], ['pub', 'Publicación'], ['adq', 'Adquisición'], ['color', 'Color'], ['alto', 'Tamaño']];
  // Valor por el que se ordena; null = va al final
  const VAL = {
    editorial: (d) => plano(d.editorial || '') || null, donde: (d) => plano(d.donde || '') || null,
    genero: (d) => (d.genero ? plano(d.genero) : null), nombre: (d) => (d.nombre ? sinArt(d.nombre) : null), autor: (d) => claveAutor(d) || null, pub: (d) => d.pub || null, adq: (d) => d.adq || null,
    color: (d) => { if (!d.color) return null; const x = hsl(d.color), f = familia(d.color); return f * 1000 + (f >= 9 ? (1 - x.l) * 900 : (f === 0 || f === 7 ? (x.h + 180) % 360 : x.h) + (1 - x.l) * 60); },
    alto: (d) => (d.fmt === 'd' || !d.alto ? null : d.alto),
  };
  const desempate = (a, b) => cmp(sinArt(titulo(a.d)), sinArt(titulo(b.d))) || (a.id < b.id ? -1 : 1);
  function ordenar(l, campo, baja) {
    const v = new Map(l.map((r) => [r, VAL[campo](r.d)])), s = baja ? -1 : 1;
    return [...l].sort((a, b) => {
      const x = v.get(a), y = v.get(b);
      if (x === null || y === null) return x === y ? desempate(a, b) : x === null ? 1 : -1;
      return s * (typeof x === 'number' ? x - y : cmp(x, y)) || (campo === 'genero' ? cmp(claveAutor(a.d), claveAutor(b.d)) : 0) || desempate(a, b);
    });
  }

  /* ---------- grupos y métricas ---------- */
  function grupoDe(d, campo, tiposL) {
    switch (campo) {
      case 'genero': return d.genero ? [plano(d.genero), d.genero] : ['', 'Sin género'];
      case 'editorial': return d.editorial ? [plano(d.editorial), d.editorial] : ['', 'Sin editorial'];
      case 'donde': return d.donde ? [plano(d.donde), d.donde] : ['', 'Sin sitio'];
      case 'autor': { const a = primero(d.autor); return a ? [plano(a), a] : ['', 'Sin autor']; }
      case 'plat': { const p = tiposL.find((x) => x.id === d.plat); return p ? [p.id, p.n] : ['', 'Sin plataforma']; }
      case 'nombre': { const c = sinArt(d.nombre)[0] || ''; return !c ? ['', 'Sin título'] : /[a-z]/.test(c) ? [c, c.toUpperCase()] : ['0', '0–9 y otros']; }
      case 'pub': { const a = d.pub.slice(0, 3); return a ? [a, `De ${a}0 a ${a}9`] : ['', 'Sin fecha de publicación']; }
      case 'adq': { const a = d.adq.slice(0, 4); return a ? [a, a] : ['', 'Sin fecha de adquisición']; }
      case 'color': { const f = familia(d.color); return f === 12 ? ['', 'Sin color'] : [String(f).padStart(2, '0'), FAMILIAS[f][0]]; }
      case 'alto': { if (d.fmt === 'd') return ['', 'En digital']; const i = BANDAS.findIndex((b) => d.alto >= b[0] && d.alto < b[1]); return d.alto && i >= 0 ? [String(i), BANDAS[i][2]] : ['', 'Sin medir']; }
      default: { const t = tiposL.find((x) => x.id === d.tipo); return t ? [t.id, t.n] : ['', 'Sin tipo']; }
    }
  }
  const COMPLETO = { editorial: '', donde: '', genero: '', autor: '', pub: '', adq: '', color: '', tipo: 'otro' };
  const lleno = (d) => ({ ...COMPLETO, ...d });
  function agrupar(l, campo, tiposL) { // conserva el orden en que llegan
    const g = new Map();
    for (const r of l) { const [k, n] = grupoDe(lleno(r.d), campo, tiposL); if (!g.has(k)) g.set(k, { k, n, l: [] }); g.get(k).l.push(r); }
    return [...g.values()];
  }
  // quien: '' cualquiera de los dos, '1', '2', 'y' los dos
  const hecho = (d, quien) => { const a = d.l1 === 2, b = d.l2 === 2; return quien === '1' ? a : quien === '2' ? b : quien === 'y' ? a && b : a || b; };
  // Abandonado: no cuenta como pendiente. Con «cualquiera», solo si lo han dejado los dos
  // Sin marcar (4): tampoco cuenta como pendiente
  function dejado(d, quien) {
    if (hecho(d, quien)) return false; const a = d.l1 || 0, b = d.l2 || 0;
    return quien === '1' ? a === 3 : quien === '2' ? b === 3 : quien === 'y' ? a === 3 || b === 3 : a > 2 && b > 2 && (a === 3 || b === 3);
  }
  function sinMarcar(d, quien) {
    if (hecho(d, quien) || dejado(d, quien)) return false; const a = d.l1 === 4, b = d.l2 === 4;
    return quien === '1' ? a : quien === '2' ? b : quien === 'y' ? a || b : a && b;
  }
  // Año en que se terminó: con «cualquiera», el primero de los dos; con «los dos», el último
  function anioFin(d, quien) {
    if (!hecho(d, quien)) return ''; const a = d.l1 === 2 ? (d.f1 || '').slice(0, 4) : '', b = d.l2 === 2 ? (d.f2 || '').slice(0, 4) : '';
    return quien === '1' ? a : quien === '2' ? b : quien === 'y' ? (a && b ? (a > b ? a : b) : '') : a && b ? (a < b ? a : b) : a || b;
  }
  // Un campo corregido a mano. En lo guardado antes de la versión 3 se deduce: no se escribió a la vez que el título
  const corregido = (r, k) => (r.d.man ? r.d.man.includes(k) : !!(r.d[k] && k !== 'nombre' && r.t[k] && Math.abs(r.t[k] - (r.t.nombre || 0)) > 1500));
  const corregidos = (r) => Object.keys(CORR).filter((k) => corregido(r, k));
  function metricas(l, quien) {
    const r = { n: l.length, cm: 0, min: 0, max: 0, est: 0, dig: 0, hechos: 0, dejados: 0, sin: 0 };
    for (const { d } of l) {
      if (hecho(d, quien)) r.hechos++; else if (dejado(d, quien)) r.dejados++; else if (sinMarcar(d, quien)) r.sin++;
      if (d.fmt === 'd') { r.dig++; continue; }
      r.cm += d.grosor || 0; if (d.estG || d.estA || !d.grosor || !d.alto) r.est++;
      if (d.alto) { r.min = r.min ? Math.min(r.min, d.alto) : d.alto; r.max = Math.max(r.max, d.alto); }
    }
    r.cm = Math.round(r.cm * 10) / 10; r.pend = r.n - r.hechos - r.dejados - r.sin;
    return r;
  }
  const cmTxt = (m) => `${m.est ? '≈ ' : ''}${m.cm >= 1000 ? `${num(m.cm / 100, 2)} m` : `${num(m.cm)} cm`}`;
  const rango = (m) => (!m.max ? '—' : m.min === m.max ? `${num(m.max)} cm` : `${num(m.min)}–${num(m.max)} cm`);

  return { esc, plano, nuevoId, ID, VERBOS, TIPOS, PLATS, FORMATOS, limpiar, codigo, esLibro, FAMILIAS, familia, sobre, hsl, hex, dominante, grosorDe, estimar, leerMedidas, medida, anadido, esRevista, issn, isbn10, num, hoy, fechaTxt, fechaVale, pub, hace, plural, apellido, primero, titulo, cmp, ORDENES, ordenar, agrupar, grupoDe: (d, c, t) => grupoDe(lleno(d), c, t), hecho, dejado, sinMarcar, anioFin, CORR, man, copia, corregido, corregidos, metricas, cmTxt, rango };
})();
