'use strict';
/* Alejandría · almacén (IndexedDB alejandria-datos), ajustes de este móvil (localStorage alejandria-*) y fotos */
const DB = (() => {
  const NOMBRE = 'alejandria-datos', PRE = 'alejandria-';
  let bd = null, indice = null;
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
  async function abrir() {
    const r = indexedDB.open(NOMBRE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('registros', { keyPath: 'id' }); r.result.createObjectStore('fotos', { keyPath: 'id' }); };
    bd = await pide(r);
    for (const x of await tx('registros', 'readonly', (s) => s.getAll())) { const l = M.limpiar(x); if (l) mapa.set(l.id, l); }
  }

  /* ---------- registros ---------- */
  const guardar = (l) => { l = [].concat(l); l.forEach((r) => mapa.set(r.id, r)); indice = null; return tx('registros', 'readwrite', (s) => { l.forEach((r) => s.put(r)); }); };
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
    for (const id of await idsFotos()) { const f = await foto(id); if (f && f.subida) await tx('fotos', 'readwrite', (s) => s.put({ ...f, subida: false })); }
  }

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
  function ajustes() { const r = mapa.get(AJ), d = r ? r.d : {}; return { p1: d.p1 || '', p2: d.p2 || '', tipos: d.tipos && d.tipos.length ? d.tipos : M.TIPOS, claveLibros: d.claveLibros || '', claveBgg: d.claveBgg || '' }; }
  const tipo = (id) => ajustes().tipos.find((t) => t.id === id) || { id: 'otro', n: 'Otros', v: 'usar' };
  const verbo = (d) => M.VERBOS[tipo(d.tipo).v];

  /* ---------- lo propio de este móvil ---------- */
  const ORD = M.ORDENES.map((o) => o[0]);
  const DEF = () => ({ tema: 'auto', quien: 0, sonido: true, url: '', clave: '', hoja: '', seq: 0, ultimo: 0, vista: 'lomos', nCar: 2, car: [{ t: '', o: 'color' }, { t: '', o: 'genero' }, { t: '', o: 'azar' }], escala: 2, orden: 'genero', baja: false, juntos: { genero: true, pub: true, adq: true, alto: true, nombre: false, autor: false, color: false }, cola: [], rev: [], reint: 0, script: 0, formato: 0, visto: 0, tipoEsc: 'mesa', adqEsc: 'hoy', met: 'genero', quienMet: '' });
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  function leerLocal() {
    let j = {}; try { j = obj(JSON.parse(localStorage.getItem(PRE + 'local'))); } catch (e) { /* valores por defecto */ }
    const o = DEF(), de = (k, l) => { if (l.includes(j[k])) o[k] = j[k]; };
    de('tema', ['auto', 'claro', 'oscuro']); de('quien', [1, 2]); de('vista', ['lomos', 'portadas', 'lista', 'carrusel']); de('escala', [1, 2, 3]); de('orden', ORD); de('adqEsc', ['hoy', 'no']); de('quienMet', ['', '1', '2', 'y']); de('met', ['tipo', 'genero', 'autor', 'editorial', 'donde', 'pub', 'adq', 'color', 'alto']);
    for (const k of ['sonido', 'baja']) if (typeof j[k] === 'boolean') o[k] = j[k];
    if (M.ID.test(j.tipoEsc)) o.tipoEsc = j.tipoEsc;
    if (typeof j.url === 'string' && urlValida(j.url)) o.url = j.url;
    for (const k of ['clave', 'hoja']) if (typeof j[k] === 'string') o[k] = j[k].slice(0, 200);
    for (const k of ['seq', 'ultimo', 'script', 'formato', 'visto', 'reint']) if (Number.isFinite(j[k]) && j[k] >= 0) o[k] = j[k];
    de('nCar', [1, 2, 3]); if (Array.isArray(j.car)) o.car = o.car.map((c, i) => { const x = obj(j.car[i]); return { t: M.ID.test(x.t) ? x.t : '', o: [...ORD, 'azar'].includes(x.o) ? x.o : c.o }; });
    for (const k of ORD) if (typeof obj(j.juntos)[k] === 'boolean') o.juntos[k] = j.juntos[k];
    o.cola = (Array.isArray(j.cola) ? j.cola : []).filter((x) => M.ID.test(x)).slice(0, 5000);
    o.rev = (Array.isArray(j.rev) ? j.rev : []).filter((x) => M.ID.test(x)).slice(0, 5000);
    return o;
  }
  const urlValida = (u) => /^https:\/\/script\.google\.com\/[\w\-./]+\/exec$/.test(u);
  const local = leerLocal();
  const guardarLocal = () => { try { localStorage.setItem(PRE + 'local', JSON.stringify(local)); } catch (e) { /* sin espacio */ } };
  const borrador = {
    leer() { try { const b = JSON.parse(localStorage.getItem(PRE + 'borrador')), l = b && M.limpiar({ id: b.id || 'x', col: 'objeto', d: b.d }); return l ? { id: b.id && M.ID.test(b.id) ? b.id : null, d: l.d, quien: String(b.quien || '').slice(0, 80), prev: M.fechaVale(b.prev) ? b.prev : '', mano: M.man(b.mano) } : null; } catch (e) { return null; } },
    guardar(b) { try { localStorage.setItem(PRE + 'borrador', JSON.stringify(b)); } catch (e) { /* sin espacio */ } },
    borrar() { localStorage.removeItem(PRE + 'borrador'); },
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
    await tx('fotos', 'readwrite', (s) => s.put(f));
    return f.id;
  }
  async function colorDe(id) {
    const f = await foto(id); if (!f) return '';
    const img = await createImageBitmap(f.mini), c = lienzo(img, 80); img.close();
    return M.dominante(c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  }
  const foto = (id) => tx('fotos', 'readonly', (s) => s.get(id));
  const idsFotos = () => tx('fotos', 'readonly', (s) => s.getAllKeys());
  async function fotoSubida(id) { const f = await foto(id); if (f) await tx('fotos', 'readwrite', (s) => s.put({ ...f, subida: true })); }
  async function url(id, mini) {
    const k = id + (mini ? ':m' : '');
    if (urls.has(k)) return urls.get(k);
    const f = await foto(id); if (!f) return null;
    if (!urls.has(k)) urls.set(k, URL.createObjectURL(mini ? f.mini : f.blob));
    return urls.get(k);
  }
  function fotosUsadas() { const s = new Set(); for (const r of mapa.values()) if (r.col === 'objeto' && !r.d.borrado) { if (r.d.foto) s.add(r.d.foto); if (r.d.lomo) s.add(r.d.lomo); } return s; }
  async function limpiarFotos() { const usadas = fotosUsadas(); for (const id of await idsFotos()) if (!usadas.has(id)) await tx('fotos', 'readwrite', (s) => s.delete(id)); }

  async function borrarTodo() {
    bd.close();
    await new Promise((ok) => { const r = indexedDB.deleteDatabase(NOMBRE); r.onsuccess = r.onerror = r.onblocked = ok; });
    Object.keys(localStorage).filter((k) => k.startsWith(PRE)).forEach((k) => localStorage.removeItem(k));
  }
  return { abrir, todos, uno, pendientes, cambiar, mezclar, enviados, reenviarTodo, prestamo, atrasados, enCasa, biblioteca, ajustes, tipo, verbo, AJ, local, guardarLocal, urlValida, borrador, ponerFoto, colorDe, foto, idsFotos, fotoSubida, url, fotosUsadas, limpiarFotos, borrarTodo, crudos: () => [...mapa.values()], set alCambiar(f) { alCambiar = f; } };
})();
