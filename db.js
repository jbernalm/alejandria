'use strict';
/* Alejandría · almacén (IndexedDB alejandria-datos), ajustes de este móvil (localStorage alejandria-*) y fotos */
const DB = (() => {
  const NOMBRE = 'alejandria-datos', PRE = 'alejandria-';
  let bd = null, indice = null, clave = null, vieja = null, turno = Promise.resolve(); // clave: solo si hay PIN; vive en memoria
  const mapa = new Map();   // id → registro
  const urls = new Map();   // id:mini → objectURL
  let alCambiar = () => {};

  const pide = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
  function tx(tienda, modo, fn) {
    return new Promise((ok, mal) => {
      const t = bd.transaction(tienda, modo); const r = fn(t.objectStore(tienda));
      t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = t.onabort = () => mal(t.error);
    });
  }
  /* ---------- cifrado: con PIN, cada registro y cada foto se guardan cifrados ---------- */
  const MEDIAS = PRE + 'cripto-medias', TEMA = PRE + 'tema';
  const cifrarReg = async (r) => (clave ? { id: r.id, c: await Cripto.cifrar(clave, r, 'reg:' + r.id) } : r);
  async function leerReg(x) { if (!x || x.c === undefined) return x; if (!clave) throw new Error('sin-llave'); try { const r = await Cripto.descifrar(clave, x.c, 'reg:' + x.id); return r && r.id === x.id ? r : null; } catch (e) { return null; } }
  const bytes = async (b) => new Uint8Array(await b.arrayBuffer()), jpg = (u) => new Blob([u], { type: 'image/jpeg' });
  const cifrarFoto = async (f) => (clave ? { id: f.id, c: await Cripto.cifrarBytes(clave, await bytes(f.blob), 'foto:' + f.id), cm: await Cripto.cifrarBytes(clave, await bytes(f.mini), 'mini:' + f.id), subida: f.subida } : f);
  async function leerFoto(f) {
    if (!f || !f.c) return f; const k = clave || vieja; if (!k) return undefined;
    return { id: f.id, blob: jpg(await Cripto.descifrarBytes(k, f.c, 'foto:' + f.id)), mini: jpg(await Cripto.descifrarBytes(k, f.cm, 'mini:' + f.id)), subida: f.subida };
  }
  // Pasa todo lo guardado a cifrado (k) o a sin cifrar (null). Si se corta a medias, se termina al volver a abrir
  async function recifrar(k) {
    localStorage.setItem(MEDIAS, '1'); if (!k) vieja = clave; clave = k;
    guardarLocal(); if (bor) borrador.guardar(bor); await guardar([...mapa.values()]);
    for (const id of await idsFotos()) { const f = await tx('fotos', 'readonly', (s) => s.get(id)); if (f && !!f.c !== !!k) { const n = await cifrarFoto(await leerFoto(f)); await tx('fotos', 'readwrite', (s) => s.put(n)); } }
    if (!k) localStorage.removeItem(TEMA);
    await listo(); localStorage.removeItem(MEDIAS);
  }
  const listo = () => Promise.all([turno, turnoL]);

  async function abrir(k) {
    clave = k || null;
    const r = indexedDB.open(NOMBRE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('registros', { keyPath: 'id' }); r.result.createObjectStore('fotos', { keyPath: 'id' }); };
    bd = await pide(r);
    for (const x of await Promise.all((await tx('registros', 'readonly', (s) => s.getAll())).map(leerReg))) { const l = M.limpiar(x); if (l) mapa.set(l.id, l); }
    if (clave) { const c = localStorage.getItem(PRE + 'local') || ''; if (c.startsWith('c1:')) { const j = await Cripto.descifrar(clave, c, 'local').catch(() => null), t = local.tema; Object.assign(local, leerLocal(j)); if (!j) local.tema = t; } }
    cerrado = false; bor = await leerBorrador();
    if (localStorage.getItem(MEDIAS)) recifrar(clave).catch(() => {});
  }

  /* ---------- registros ---------- */
  // Por turnos: cifrar tarda, y lo último que se guarda tiene que ser lo último que ha cambiado
  function guardar(l) {
    l = [].concat(l); l.forEach((r) => mapa.set(r.id, r)); indice = null; const ids = [...new Set(l.map((r) => r.id))];
    const p = turno.then(async () => { const x = await Promise.all(ids.map((id) => cifrarReg(mapa.get(id)))); await tx('registros', 'readwrite', (s) => { x.forEach((r) => s.put(r)); }); });
    turno = p.catch(() => {}); return p;
  }
  const todos = (col) => [...mapa.values()].filter((r) => r.col === col && !r.d.borrado);
  const uno = (id) => { const r = mapa.get(id); return r && !r.d.borrado ? r : null; };
  const pendientes = () => [...mapa.values()].filter((r) => r.pend);
  // Cambia solo los campos que son distintos; cada uno lleva su hora
  async function cambiar(id, col, campos) {
    const antes = mapa.get(id);
    const r = antes ? structuredClone(antes) : { id, col, creado: Date.now(), d: {}, t: {}, pend: false, mod: 0 };
    let hay = !antes;
    for (const [k, v] of Object.entries(campos)) {
      if (antes && JSON.stringify(antes.d[k]) === JSON.stringify(v)) continue;
      r.d[k] = v; r.t[k] = Math.max(Date.now(), (r.t[k] || 0) + 1); hay = true;
    }
    if (!hay) return antes;
    r.mod = Math.max(Date.now(), r.mod + 1); r.pend = true;
    const l = M.limpiar(r);
    await guardar(l); alCambiar();
    return l;
  }
  // Mezcla lo que llega: en cada campo gana el cambio más reciente
  async function mezclar(lista) {
    const salen = []; let hay = false;
    for (const x of lista) {
      const n = M.limpiar(x); if (!n) continue;
      const r = mapa.get(n.id);
      if (!r) { n.pend = false; mapa.set(n.id, n); salen.push(n); hay = true; continue; }
      if (r.col !== n.col) continue;
      const m = structuredClone(r);
      for (const k of Object.keys(n.d)) if ((n.t[k] || 0) > (m.t[k] || 0) || !(k in m.d) || (!r.pend && n.t[k] === m.t[k])) { if (JSON.stringify(m.d[k]) !== JSON.stringify(n.d[k])) hay = true; m.d[k] = n.d[k]; m.t[k] = n.t[k] || 0; }
      if (n.creado && (!m.creado || n.creado < m.creado)) m.creado = n.creado;
      mapa.set(m.id, m); salen.push(m);
    }
    if (salen.length) await guardar(salen);
    return hay;
  }
  const enviados = (l) => guardar(l.map((x) => { const r = mapa.get(x.id); return r && r.mod === x.mod ? { ...r, pend: false } : r; }).filter(Boolean));
  async function reenviarTodo() {
    await guardar([...mapa.values()].map((r) => ({ ...r, pend: true })));
    for (const id of await idsFotos()) { const f = await foto(id); if (f && f.subida) await marcar(id, false); }
  }

  /* ---------- papelera: lo borrado se puede recuperar durante 30 días ---------- */
  const DIAS_PAPELERA = 30, enPapelera = (r) => r.d.borrado && (r.t.borrado || 0) > Date.now() - DIAS_PAPELERA * 864e5;
  const papelera = () => [...mapa.values()].filter((r) => r.col === 'objeto' && enPapelera(r)).sort((a, b) => b.t.borrado - a.t.borrado);
  async function recuperar(id) {
    const r = mapa.get(id); if (!r || !r.d.borrado) return;
    for (const p of [...mapa.values()]) if (p.col === 'prestamo' && p.d.de === id && p.d.borrado && Math.abs(p.t.borrado - r.t.borrado) < 10000) await cambiar(p.id, 'prestamo', { borrado: false }); // los que se borraron con ella
    await cambiar(id, 'objeto', { borrado: false });
  }
  /* Volver a una copia: sus fichas quedan como estaban ese día. Lo añadido después no se toca */
  function difieren(lista) {
    const salen = [], n = { borradas: 0, cambiadas: 0 };
    for (const x of lista) {
      const c = M.limpiar(x); if (!c || c.d.borrado) continue; const r = mapa.get(c.id); if (r && r.col !== c.col) continue;
      const d = { ...c.d, borrado: false }; if (r && c.col !== 'ajustes') { const v = M.limpiar({ id: c.id, col: c.col, d: Object.fromEntries(Object.keys(r.d).map((k) => [k, undefined])) }).d; for (const k of Object.keys(v)) if (!(k in d)) d[k] = v[k]; }
      const m = r ? structuredClone(r) : { ...c, d: {}, t: {} }; let hay = false;
      for (const [k, v] of Object.entries(d)) { if (JSON.stringify(m.d[k]) === JSON.stringify(v) || (k === 'borrado' && !m.d.borrado)) continue; m.d[k] = v; m.t[k] = Math.max(Date.now(), (m.t[k] || 0) + 1); hay = true; }
      if (!hay) continue; if (c.col === 'objeto') { if (!r || r.d.borrado) n.borradas++; else n.cambiadas++; }
      m.pend = true; m.mod = Math.max(Date.now(), (m.mod || 0) + 1); salen.push(m);
    }
    return { salen, ...n };
  }
  async function volverA(lista) { const { salen } = difieren(lista); if (salen.length) { await guardar(salen); alCambiar(); } }

  /* ---------- préstamos: uno abierto como mucho por objeto ---------- */
  function abiertos() {
    if (!indice) { indice = new Map(); for (const p of todos('prestamo')) if (!p.d.hasta && uno(p.d.de)) { const y = indice.get(p.d.de); if (!y || y.creado < p.creado) indice.set(p.d.de, p); } }
    return indice;
  }
  const prestamo = (id) => abiertos().get(id) || null;
  const atrasados = () => [...abiertos().values()].filter((p) => p.d.prev && p.d.prev < M.hoy());
  // Lo que está en la biblioteca: lo vuestro y lo que os han prestado y aún no habéis devuelto
  const enCasa = (r) => !r.d.ajeno || !!(prestamo(r.id) && prestamo(r.id).d.entra);
  const biblioteca = () => todos('objeto').filter(enCasa);

  /* ---------- ajustes compartidos ---------- */
  const AJ = 'ajustes';
  function ajustes() { const r = mapa.get(AJ), d = r ? r.d : {}; return { p1: d.p1 || '', p2: d.p2 || '', tipos: d.tipos && d.tipos.length ? d.tipos : M.TIPOS, plats: d.plats && d.plats.length ? d.plats : M.PLATS, claveLibros: d.claveLibros || '', claveBgg: d.claveBgg || '' }; }
  const tipo = (id) => ajustes().tipos.find((t) => t.id === id) || { id: 'otro', n: 'Otros', v: 'usar' };
  const esVideo = (d) => tipo(d.tipo).v === 'pasar';
  const plat = (d) => (d.plat && esVideo(d) && ajustes().plats.find((p) => p.id === d.plat)) || null;
  const estimar = (d) => M.estimar(d, tipo(d.tipo).v, plat(d));
  const verbo = (d) => M.VERBOS[tipo(d.tipo).v];

  /* ---------- lo propio de este móvil ---------- */
  const ORD = M.ORDENES.map((o) => o[0]);
  const DEF = () => ({ tema: 'auto', quien: 0, sonido: true, url: '', clave: '', hoja: '', seq: 0, ultimo: 0, vista: 'lomos', nCar: 2, car: [{ t: '', o: 'color' }, { t: '', o: 'genero' }, { t: '', o: 'azar' }], escala: 2, orden: 'genero', baja: false, juntos: { genero: true, pub: true, adq: true, alto: true, nombre: false, autor: false, color: false }, cola: [], rev: [], reint: 0, script: 0, formato: 0, visto: 0, copiaVista: 0, copias: [], pinNo: false, tipoEsc: 'mesa', platEsc: '', adqEsc: 'hoy', met: 'genero', quienMet: '' });
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  let cerrado = false, turnoL = Promise.resolve(); // cerrado: los ajustes están cifrados y aún no se ha puesto el PIN
  function leerLocal(ya) {
    let j = obj(ya); const c = localStorage.getItem(PRE + 'local') || '';
    if (ya === undefined) { if (c.startsWith('c1:')) { cerrado = true; j = { tema: localStorage.getItem(TEMA) }; } else try { j = obj(JSON.parse(c)); } catch (e) { /* valores por defecto */ } }
    const o = DEF(), de = (k, l) => { if (l.includes(j[k])) o[k] = j[k]; };
    de('tema', ['auto', 'claro', 'oscuro']); de('quien', [1, 2]); de('vista', ['lomos', 'portadas', 'lista', 'carrusel']); de('escala', [1, 2, 3]); de('orden', ORD); de('adqEsc', ['hoy', 'no']); de('quienMet', ['', '1', '2', 'y']); de('met', ['tipo', 'genero', 'autor', 'editorial', 'donde', 'pub', 'adq', 'color', 'alto', 'plat']);
    o.copias = (Array.isArray(j.copias) ? j.copias : []).map(M.copia).filter(Boolean).slice(0, 8);
    for (const k of ['sonido', 'baja', 'pinNo']) if (typeof j[k] === 'boolean') o[k] = j[k];
    for (const k of ['tipoEsc', 'platEsc']) if (M.ID.test(j[k])) o[k] = j[k];
    if (typeof j.url === 'string' && urlValida(j.url)) o.url = j.url;
    for (const k of ['clave', 'hoja']) if (typeof j[k] === 'string') o[k] = j[k].slice(0, 200);
    for (const k of ['seq', 'ultimo', 'script', 'formato', 'visto', 'reint', 'copiaVista']) if (Number.isFinite(j[k]) && j[k] >= 0) o[k] = j[k];
    de('nCar', [1, 2, 3]); if (Array.isArray(j.car)) o.car = o.car.map((c, i) => { const x = obj(j.car[i]); return { t: M.ID.test(x.t) ? x.t : '', o: [...ORD, 'azar'].includes(x.o) ? x.o : c.o }; });
    for (const k of ORD) if (typeof obj(j.juntos)[k] === 'boolean') o.juntos[k] = j.juntos[k];
    o.cola = (Array.isArray(j.cola) ? j.cola : []).filter((x) => M.ID.test(x)).slice(0, 5000);
    o.rev = (Array.isArray(j.rev) ? j.rev : []).filter((x) => M.ID.test(x)).slice(0, 5000);
    return o;
  }
  const urlValida = (u) => /^https:\/\/script\.google\.com\/[\w\-./]+\/exec$/.test(u);
  const local = leerLocal();
  // Con PIN se cifra: una escritura detrás de otra, siempre con lo último
  function guardarCifrable(k, dato) {
    if (!clave) { try { localStorage.setItem(PRE + k, JSON.stringify(dato())); } catch (e) { /* sin espacio */ } return; }
    turnoL = turnoL.then(async () => { const v = dato(); if (v === null) return; const x = clave ? await Cripto.cifrar(clave, v, k) : JSON.stringify(v); if (dato() !== null) localStorage.setItem(PRE + k, x); }).catch(() => {});
  }
  function guardarLocal() { if (cerrado) return; if (clave) try { localStorage.setItem(TEMA, local.tema); } catch (e) { /* sin espacio */ } guardarCifrable('local', () => local); }
  let bor = null;
  async function leerBorrador() {
    try {
      const c = localStorage.getItem(PRE + 'borrador') || 'null', b = c.startsWith('c1:') ? await Cripto.descifrar(clave, c, 'borrador') : JSON.parse(c), l = b && M.limpiar({ id: b.id || 'x', col: 'objeto', d: b.d });
      return l ? { id: b.id && M.ID.test(b.id) ? b.id : null, d: l.d, quien: String(b.quien || '').slice(0, 80), prev: M.fechaVale(b.prev) ? b.prev : '', mano: M.man(b.mano) } : null;
    } catch (e) { return null; }
  }
  const borrador = {
    leer: () => bor,
    guardar(b) { bor = b; guardarCifrable('borrador', () => bor); },
    borrar() { bor = null; localStorage.removeItem(PRE + 'borrador'); },
  };

  /* ---------- fotos: { id, blob, mini, subida } ---------- */
  function lienzo(img, lado) {
    const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  const aJpg = (c, q) => new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo leer la foto'))), 'image/jpeg', q));
  async function reducir(origen, lado, q) { const img = await createImageBitmap(origen, { imageOrientation: 'from-image' }), c = lienzo(img, lado); img.close(); return aJpg(c, q); }
  async function ponerFoto(blob, id, subida) {
    const grande = subida ? blob : await reducir(blob, 900, 0.82);
    const f = { id: id || M.nuevoId(), blob: grande, mini: await reducir(grande, 320, 0.8), subida: !!subida };
    const x = await cifrarFoto(f); await tx('fotos', 'readwrite', (s) => s.put(x));
    return f.id;
  }
  async function colorDe(id) {
    const f = await foto(id); if (!f) return '';
    const img = await createImageBitmap(f.mini), c = lienzo(img, 80); img.close();
    return M.dominante(c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  }
  const foto = async (id) => leerFoto(await tx('fotos', 'readonly', (s) => s.get(id))).catch(() => undefined);
  const marcar = (id, subida) => tx('fotos', 'readwrite', (s) => { const r = s.get(id); r.onsuccess = () => { if (r.result) s.put({ ...r.result, subida }); }; });
  const idsFotos = () => tx('fotos', 'readonly', (s) => s.getAllKeys());
  const fotoSubida = (id) => marcar(id, true);
  const urlYa = (id, mini) => urls.get(id + (mini ? ':m' : '')) || '';
  async function url(id, mini) {
    const k = id + (mini ? ':m' : '');
    if (urls.has(k)) return urls.get(k);
    const f = await foto(id); if (!f) return null;
    if (!urls.has(k)) urls.set(k, URL.createObjectURL(mini ? f.mini : f.blob));
    return urls.get(k);
  }
  function fotosUsadas(solo) { const s = new Set(); for (const r of mapa.values()) if (r.col === 'objeto' && (!r.d.borrado || (!solo && enPapelera(r)))) { if (r.d.foto) s.add(r.d.foto); if (r.d.lomo) s.add(r.d.lomo); } return s; }
  async function limpiarFotos() { const usadas = fotosUsadas(); for (const id of await idsFotos()) if (!usadas.has(id)) await tx('fotos', 'readwrite', (s) => s.delete(id)); }

  async function borrarTodo() {
    if (bd) bd.close();
    await new Promise((ok) => { const r = indexedDB.deleteDatabase(NOMBRE); r.onsuccess = r.onerror = r.onblocked = ok; });
    Object.keys(localStorage).filter((k) => k.startsWith(PRE)).forEach((k) => localStorage.removeItem(k));
  }
  return { urlYa, listo, recifrar, papelera, recuperar, DIAS_PAPELERA, difieren, volverA, abrir, todos, uno, pendientes, cambiar, mezclar, enviados, reenviarTodo, prestamo, atrasados, enCasa, biblioteca, ajustes, tipo, esVideo, plat, estimar, verbo, AJ, local, guardarLocal, urlValida, borrador, ponerFoto, colorDe, foto, idsFotos, fotoSubida, url, fotosUsadas, limpiarFotos, borrarTodo, crudos: () => [...mapa.values()], set alCambiar(f) { alCambiar = f; } };
})();
