'use strict';
/* Alejandría · navegación, lector de códigos, acciones y arranque */
const $ = (s) => document.querySelector(s);
const L = DB.local;
const E = { version: 'v7', ruta: { p: 'biblioteca' }, ed: null, modal: null, recargar: false, tarde: false, f: V.FILTROS0(), lomo: '', esc: { l: [], camara: false }, seg: 'fuera', copias: {}, tipoMet: '', todosMet: false, foto: 'foto', elegir: null };
const TABS = [['biblioteca', 'books', 'Biblioteca'], ['prestamos', 'handshake', 'Préstamos'], ['metricas', 'chart-bar', 'Métricas'], ['ajustes', 'gear-six', 'Ajustes']];
const esTab = (p) => TABS.some((t) => t[0] === p);
const act = () => DB.uno(E.ruta.id);

/* ---------- pintar ---------- */
function pintar(y) {
  const { p } = E.ruta, r = act(), main = $('#main');
  let titulo = '', html = '', pie = '', acc = '';
  if (p === 'biblioteca') { titulo = 'Alejandría'; html = V.biblioteca(E.f); pie = `${E.lomo ? V.tira(E.lomo) : ''}<button class="fab" data-a="nuevo" aria-label="Añadir">${ico('plus')}</button>`; }
  else if (p === 'prestamos') { titulo = 'Préstamos'; html = V.prestamos(E.seg); if (E.seg !== 'hist') pie = `<button class="fab" data-a="nuevoPrestamo" aria-label="${E.seg === 'fuera' ? 'Prestar algo' : 'Apuntar algo prestado'}">${ico('plus')}</button>`; }
  else if (p === 'metricas') { titulo = 'Métricas'; html = V.metricas(E.tipoMet); } else if (p === 'ajustes') { titulo = 'Ajustes'; html = V.ajustes(); } else if (p === 'ayuda') { titulo = 'Ayuda'; html = V.ayuda(); }
  else if (p === 'papelera') { titulo = 'Papelera'; html = V.papelera(); } else if (p === 'copias') { titulo = 'Copias en Drive'; html = V.copias(E.copias); }
  else if (p === 'escanear') { titulo = 'Escanear'; html = V.escanear(E.esc); }
  else if (p === 'ficha') { if (r) { html = V.ficha(r); acc = `<button class="b-ico" data-a="borrar" aria-label="Borrar">${ico('trash')}</button><button class="b-ico" data-a="editar" aria-label="Editar">${ico('pencil-simple')}</button>`; } else { titulo = 'No está'; html = '<div class="vacio"><h2>Ya no existe</h2><p>Se ha borrado, quizá desde el otro móvil.</p></div>'; } }
  else if (p === 'editor') { titulo = E.ed.id ? 'Editar' : 'Ficha nueva'; html = V.editor(E.ed, !E.ed.id); pie = `<div class="pie">${V.btn('atras', '', 'Cancelar', 'sec')}${V.btn('guardar', 'check', 'Guardar', 'pri')}</div>`; }
  $('#barra').innerHTML = `${esTab(p) ? '' : `<button class="b-ico" data-a="atras" aria-label="Atrás">${ico('caret-left')}</button>`}<h1>${titulo}</h1>${acc}${p === 'editor' ? '' : '<button class="nube" data-a="nube"></button>'}`;
  main.innerHTML = html; $('#pie').innerHTML = pie; const tarde = DB.atrasados().length;
  $('#nav').innerHTML = TABS.map(([k, i, t]) => `<button data-a="tab" data-x="${k}" class="${k === p ? 'activo' : ''}"${k === p ? ' aria-current="page"' : ''}>${ico(i)}<span>${t}</span>${k === 'prestamos' && tarde ? `<i class="num" aria-label="${tarde} atrasados">${tarde}</i>` : ''}</button>`).join('');
  document.body.className = `p-${p}${esTab(p) ? '' : ' sin-nav'}${p === 'biblioteca' && E.lomo ? ' con-tira' : ''}`;
  nube(); vestir(main); vestir($('#pie')); document.querySelectorAll('textarea').forEach(alto);
  if (p === 'escanear') enfocar(); else apagarCamara();
  despierta(); scrollTo(0, y || 0);
}
const repintar = () => { const c = $('.chips'), x = c ? c.scrollLeft : 0; pintar(scrollY); const n = $('.chips'); if (n) n.scrollLeft = x; };
const trozo = (s, html) => { const n = $(s); if (n) { n.innerHTML = html; vestir(n); n.querySelectorAll('textarea').forEach(alto); } };
// Los colores y las medidas se ponen aquí: la política de seguridad no deja estilos escritos en el HTML
/* Barra de estados de la ficha: se arrastra, se toca o se mueve con las flechas. Solo se guarda al soltar */
const CRECE = 1.4; // cuánto ocupa el estado elegido respecto a los demás; igual que en styles.css
function marcar(n, i) {
  const p = [...n.querySelectorAll('.pa')], g = CRECE, m = n.querySelector('.marca'), t = p.length - 1 + g;
  p.forEach((x, j) => x.classList.toggle('on', j === i)); n.classList.toggle('sin', i < 0); n.setAttribute('aria-valuenow', i);
  if (i < 0) { n.dataset.est = ''; n.setAttribute('aria-valuetext', 'Sin marcar'); return; }
  m.style.left = `${i / t * 100}%`; m.style.width = `${g / t * 100}%`;
  n.dataset.est = p[i].dataset.e; n.setAttribute('aria-valuetext', p[i].dataset.t);
}
const pieDe = (id, n, abre) => { const r = act(); if (r && r.id === id) trozo(`[data-pie="${n}"]`, V.pieEstado(r.d, n, abre)); };
const poner = (n, i) => { marcar(n, i); return A.leido(`${n.dataset.n}|${i < 0 ? 4 : n.querySelectorAll('.pa')[i].dataset.e}`); };
let arr = null;
document.addEventListener('pointerdown', (ev) => {
  const n = ev.target.closest('.desliza'); if (!n || ev.button || arr) return; const pa = ev.target.closest('.pa'), l = [...n.querySelectorAll('.pa')], ini = Number(n.getAttribute('aria-valuenow'));
  arr = { n, id: ev.pointerId, x: ev.clientX, ini, base: pa ? l.indexOf(pa) : Math.max(0, ini), toca: pa ? l.indexOf(pa) : ini, i: ini, max: l.length - 1, paso: n.clientWidth / l.length, mov: false }; try { n.setPointerCapture(ev.pointerId); } catch (e) { /* da igual */ }
});
document.addEventListener('pointermove', (ev) => {
  if (!arr || ev.pointerId !== arr.id) return; const dx = ev.clientX - arr.x; if (!arr.mov && Math.abs(dx) < 8) return; arr.mov = true;
  const i = Math.min(arr.max, Math.max(0, arr.base + Math.round(dx / arr.paso))); if (i !== arr.i) { arr.i = i; marcar(arr.n, i); }
});
// Tocar el estado marcado lo quita
const soltar = (ev) => { if (!arr || ev.pointerId !== arr.id) return; const a = arr, i = ev.type === 'pointercancel' ? a.ini : a.mov ? a.i : a.toca === a.ini ? -1 : a.toca; arr = null; if (!a.n.isConnected) return; if (i === a.ini) marcar(a.n, i); else poner(a.n, i).catch((e) => aviso(e.message)); if (E.tarde) setTimeout(llegaron, 400); };
document.addEventListener('pointerup', soltar); document.addEventListener('pointercancel', soltar);
document.addEventListener('keydown', (ev) => {
  const n = ev.target.closest && ev.target.closest('.desliza'); if (!n) return; const v = Number(n.getAttribute('aria-valuenow')), max = Number(n.getAttribute('aria-valuemax'));
  const i = { ArrowRight: v + 1, ArrowUp: v + 1, ArrowLeft: v - 1, ArrowDown: v - 1, Home: 0, End: max, Delete: -1, Backspace: -1 }[ev.key]; if (i === undefined) return; ev.preventDefault(); if (i < -1 || i > max || i === v) return;
  const k = n.dataset.n; poner(n, i).then(() => { const y = $(`.desliza[data-n="${k}"]`); if (y) y.focus(); }).catch((e) => aviso(e.message));
});
function vestir(raiz) {
  raiz.querySelectorAll('[data-fondo]').forEach((n) => { n.style.backgroundColor = n.dataset.fondo; });
  raiz.querySelectorAll('[data-w]').forEach((n) => { n.style.width = `${n.dataset.w}px`; n.style.height = `${n.dataset.h}px`; });
  raiz.querySelectorAll('[data-ancho]').forEach((n) => { n.style.width = `${n.dataset.ancho}%`; });
  raiz.querySelectorAll('[data-alto]').forEach((n) => { n.style.height = `${n.dataset.alto}px`; });
  raiz.querySelectorAll('.desliza').forEach((n) => marcar(n, Number(n.getAttribute('aria-valuenow'))));
  raiz.querySelectorAll('img[data-foto]').forEach(ponerImg);
  if (raiz.id === 'main' || raiz.id === 'res') Carrusel.montar(raiz);
}
const mirador = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { mirador.unobserve(x.target); cargar(x.target); } }), { rootMargin: '600px' });
// Si la portada ya se ha cargado antes, se pone al momento, sin aparecer poco a poco
const ponerImg = (i) => { const u = DB.urlYa(i.dataset.foto, !!i.dataset.mini); if (u) { i.classList.add('lista'); i.src = u; } else mirador.observe(i); };
async function cargar(i) { const u = await DB.url(i.dataset.foto, !!i.dataset.mini).catch(() => null); if (u) { i.onload = () => i.classList.add('lista'); i.src = u; } }
function alto(t) { if (t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }
function nube() {
  const b = $('.nube'); if (!b) return;
  const n = DB.pendientes().length, on = Sync.lista();
  b.className = `nube b-ico${!on ? ' apagada' : Sync.error ? ' mal' : ''}${Sync.activa ? ' girando' : ''}`;
  b.innerHTML = ico(!on || Sync.error ? 'cloud-slash' : Sync.activa ? 'arrows-clockwise' : n ? 'cloud-arrow-up' : 'cloud-check') + (on && n ? `<i>${n > 99 ? '99+' : n}</i>` : '');
  b.setAttribute('aria-label', !on ? 'Sin conectar con el otro móvil' : n ? `${n} cambios sin enviar. Sincronizar` : 'Todo sincronizado');
}
let relojAviso;
function aviso(t, ms) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ver'), ms || Math.max(3200, t.length * 60)); }
function tema() {
  const o = L.tema === 'oscuro' || (L.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = o ? 'oscuro' : 'claro'; $('meta[name=theme-color]').content = o ? '#121714' : '#ebdcc8';
}
let vela = null;
async function despierta() {
  const quiere = E.ruta.p === 'escanear' && document.visibilityState === 'visible';
  try { if (quiere && !vela && navigator.wakeLock) { vela = await navigator.wakeLock.request('screen'); vela.addEventListener('release', () => { vela = null; }); } else if (!quiere && vela) { await vela.release(); vela = null; } } catch (e) { vela = null; }
}

/* ---------- navegación con el «atrás» del móvil ---------- */
function ir(p, id) { history.replaceState({ ...E.ruta, y: scrollY }, ''); E.ruta = { p, id }; history.pushState(E.ruta, ''); pintar(); }
function sustituir(p, id) { E.ruta = { p, id }; history.replaceState(E.ruta, ''); pintar(); }
const atras = () => history.back();
const sucio = () => E.ed && JSON.stringify([E.ed.d, E.ed.quien, E.ed.prev]) !== E.ed.orig;
addEventListener('popstate', async (ev) => {
  if (E.modal) { const m = E.modal; E.modal = null; E.elegir = null; $('#modal').hidden = true; $('#modal').innerHTML = ''; document.body.classList.remove('con-modal'); m.cerrar(); if (E.ruta.p === 'escanear') enfocar(); return; }
  if (E.ruta.p === 'editor' && sucio()) {
    history.pushState(E.ruta, '');
    const r = await dialogo('¿Guardar los cambios?', 'Has cambiado cosas y no están guardadas.', [['si', 'Guardar', 'pri'], ['no', 'Descartar', 'sec'], ['', 'Seguir editando', 'txt']]);
    if (r === 'si') A.guardar(); else if (r === 'no') { cerrarEditor(); atras(); }
    return;
  }
  if (E.ruta.p === 'editor') cerrarEditor();
  const s = ev.state || { p: 'biblioteca' };
  E.ruta = { p: s.p, id: s.id }; if (s.p === 'editor' && !E.ed) E.ruta = { p: 'biblioteca' };
  pintar(s.y);
});
function cerrarEditor() { E.ed = null; DB.borrador.borrar(); if (E.recargar) location.reload(); }

/* ---------- diálogos: cada uno es un paso del historial ---------- */
function abrirModal(html, clase) {
  return new Promise((ok) => {
    let valor = '', hecho = false;
    const m = $('#modal'); m.innerHTML = `<div class="caja ${clase || ''}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; document.body.classList.add('con-modal');
    E.modal = { cerrar: () => ok(valor), con: (v) => { if (hecho) return; hecho = true; valor = v; history.back(); } };
    history.pushState({ ...E.ruta, modal: 1 }, ''); vestir(m);
  });
}
const dialogo = (t, x, ops) => abrirModal(`<h2>${M.esc(t)}</h2><p>${M.esc(x)}</p><div class="ops">${ops.map(([k, n, c]) => `<button class="btn ${c}" data-a="modal" data-x="${k}">${n}</button>`).join('')}</div>`);
const confirmar = async (t, x, si) => (await dialogo(t, x, [['si', si, 'pri'], ['', 'Cancelar', 'sec']])) === 'si';
// Teclado del PIN dentro de un diálogo. listo(pin, decir) devuelve algo para terminar
async function conPin(titulo, msg, listo) { let v = null; const p = abrirModal(`<h2>${titulo}</h2>${Bloqueo.panel(msg)}<div class="ops">${V.btn('modal', '', 'Cancelar', 'sec', '')}</div>`), m = E.modal; Bloqueo.atender($('#modal'), async (pin, decir) => { v = await listo(pin, decir); if (v && E.modal === m) m.con('ok'); }); return (await p) === 'ok' ? v : null; }
const pinActual = (t, extraible) => conPin(t, 'Escribe tu PIN actual', async (pin, decir) => { decir('Comprobando…'); return Bloqueo.probar(pin, extraible); });
function pinNuevo(t) {
  let uno = ''; return conPin(t, 'Elige un PIN de 6 cifras', async (pin, decir) => {
    if (!uno) { if (/^(\d)\1{5}$/.test(pin) || '01234567890 09876543210'.includes(pin)) throw new Error('Ese PIN es muy fácil de adivinar. Elige otro'); uno = pin; decir('Escríbelo otra vez'); return null; }
    if (pin !== uno) { uno = ''; throw new Error('No coinciden. Elige el PIN otra vez'); } return pin;
  });
}
// Diálogo con campos: devuelve sus valores o null
async function preguntar(html, si, ids) { let v = null; const p = abrirModal(`${html}<div class="ops">${V.btn('modalVale', '', si, 'pri')}${V.btn('modal', '', 'Cancelar', 'sec', '')}</div>`); E.modal.vale = () => { v = ids.map((i) => $('#' + i).value.trim()); E.modal.con('ok'); }; return (await p) === 'ok' ? v : null; }

/* ---------- lector de códigos ----------
   Funciona como un teclado: escribe las cifras muy deprisa y suele acabar con Intro */
let tecleo = '', ultimaTecla = 0, relojLector = 0, audio = null;
const esTexto = (t) => t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.id !== 'lector';
const enfocar = () => { const i = $('#lector'); if (i && !E.modal) { i.value = ''; i.focus({ preventScroll: true }); } };
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && E.modal) { E.modal.con(''); return; }
  const t = ev.target, fin = ev.key === 'Enter' || ev.key === 'Tab';
  if (t.id === 'lector') { if (fin) { ev.preventDefault(); clearTimeout(relojLector); const v = t.value; t.value = ''; if (v) alLeer(v); } return; }
  if (esTexto(t)) {
    if (ev.key !== 'Enter' || t.tagName === 'TEXTAREA') return;
    ev.preventDefault();
    if (t.id === 'q-elige' || t.dataset.q !== undefined) { const c = M.codigo(t.value); if (c) { t.value = ''; if (t.dataset.q !== undefined) E.f.q = ''; alLeer(c); } else t.blur(); } else if (t.dataset.c === 'codigo') A.edBuscar(); else if (t.id === 'q-juego') A.buscaJuego(); else if (E.modal && E.modal.vale) E.modal.vale(); else t.blur();
    return;
  }
  const ahora = performance.now(); if (ahora - ultimaTecla > 120) tecleo = ''; ultimaTecla = ahora;
  if (/^[\dXx]$/.test(ev.key)) { tecleo += ev.key; clearTimeout(relojLector); relojLector = setTimeout(() => { if (M.codigo(tecleo) && tecleo.length >= 12) { const v = tecleo; tecleo = ''; alLeer(v); } }, 200); } else if (fin && tecleo.length >= 8) { ev.preventDefault(); clearTimeout(relojLector); const v = tecleo; tecleo = ''; alLeer(v); }
});
function alLector(t) { clearTimeout(relojLector); relojLector = setTimeout(() => { const v = t.value; if (v.length >= 8) { t.value = ''; alLeer(v); } else relojLector = setTimeout(() => { t.value = ''; }, 800); }, 180); }
function pitido(bien) {
  if (navigator.vibrate) navigator.vibrate(bien ? 40 : [60, 60, 60]);
  if (!L.sonido) return;
  try { audio = audio || new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.frequency.value = bien ? 1320 : 220; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + (bien ? 0.12 : 0.3)); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3); } catch (e) { /* sin sonido */ }
}
const conCodigo = (c) => DB.biblioteca().filter((r) => r.d.codigo === c);
async function alLeer(v) {
  const c = M.codigo(v);
  if (!c) { pitido(false); marca('mal'); aviso(`«${String(v).slice(0, 20)}» no es un código válido. Vuelve a leerlo`); return; }
  if (E.elegir) { const r = conCodigo(c).find((x) => !x.d.ajeno && !DB.prestamo(x.id)); pitido(!!r); if (r) E.modal.con(r.id); else aviso('Ese código no está disponible para prestar'); return; }
  if (E.modal) { pitido(false); return; }
  const esc = E.ruta.p === 'escanear', rev = M.esRevista(c) || conCodigo(c).some((r) => r.d.tipo === 'revista');
  if (E.ruta.p === 'editor') { pitido(true); E.ed.d.codigo = c; await A.edBuscar(); return; }
  const ya = conCodigo(c);
  if (!esc) { if (ya.length > 1 && rev) { pitido(true); E.f = { ...V.FILTROS0(), q: c }; E.lomo = ''; if (E.ruta.p === 'biblioteca') repintar(); else { E.ruta = { p: 'biblioteca' }; history.replaceState(E.ruta, ''); pintar(); } return; } if (ya.length) { pitido(true); if (E.ruta.p === 'ficha') sustituir('ficha', ya[0].id); else ir('ficha', ya[0].id); return; } E.esc = { l: [], camara: false }; ir('escanear'); }
  pitido(!ya.length || rev); marca('lee');
  if (ya.length && !rev) { E.esc.l = [{ id: ya[0].id, rep: true }, ...E.esc.l.filter((x) => !(x.rep && x.id === ya[0].id))]; pintarTanda(); return; }
  await alta(c, M.anadido(v));
}
async function alta(c, mas) {
  const tipos = DB.ajustes().tipos, libro = M.esLibro(c), antes = libro ? [] : DB.todos('objeto').filter((r) => r.d.codigo === c && r.d.nombre).sort((a, b) => b.creado - a.creado), rev = !libro && (antes[0] ? antes[0].d.tipo === 'revista' : M.esRevista(c)), t = tipos.find((x) => x.id === (libro ? 'libro' : rev ? 'revista' : antes[0] ? antes[0].d.tipo : L.tipoEsc)) || tipos.find((x) => (x.v === 'leer') === libro) || tipos[0];
  const d = { nombre: '', tipo: t.id, fmt: 'f', codigo: c, adq: L.adqEsc === 'hoy' ? M.hoy() : '', l1: 4, l2: 4 }, id = M.nuevoId(); // lo nuevo entra sin marcar
  if (rev && mas) d.num = String(Number(mas));
  if (antes[0]) for (const k of ['nombre', 'autor', 'editorial', 'genero', 'alto', 'ancho', 'grosor', 'estA', 'estG', 'donde', 'plat']) if (antes[0].d[k]) d[k] = antes[0].d[k]; // ya se conoce ese código
  if (t.v === 'pasar' && !DB.plat(d)) { const p = DB.ajustes().plats.find((x) => x.id === L.platEsc && x.f); d.plat = p ? p.id : ''; }
  const pl = DB.plat(d); if (pl && !pl.f) d.fmt = 'd';
  await DB.cambiar(id, 'objeto', { ...d, ...DB.estimar(d) });
  E.esc.l.unshift({ id }); if (!antes[0]) Catalogo.encolar(id); pintarTanda();
}
const pintarTanda = () => { if (E.ruta.p === 'escanear') trozo('#tanda', V.tanda(E.esc)); };
let relojMarca;
function marca(c) { const n = $('#escucha'); if (!n) return; n.classList.remove('lee', 'mal'); n.classList.add(c); clearTimeout(relojMarca); relojMarca = setTimeout(() => n.classList.remove(c), 700); }

/* cámara: el detector de códigos de Chrome en Android */
let chorro = null, vuelta = 0;
async function encenderCamara() {
  const formatos = window.BarcodeDetector ? await BarcodeDetector.getSupportedFormats().catch(() => []) : [];
  if (!formatos.includes('ean_13')) { aviso('Este navegador no lee códigos con la cámara. Usa el lector o escribe el número', 5000); return; }
  try { chorro = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch (e) { aviso('No hay permiso para usar la cámara'); return; }
  if (E.ruta.p !== 'escanear') { apagarCamara(); return; }
  E.esc.camara = true; const v = $('#video'); $('#visor').hidden = false; v.srcObject = chorro; await v.play().catch(() => {}); botonCamara();
  const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'].filter((f) => formatos.includes(f)) }), n = ++vuelta; let antes = '', hecho = '', cuando = 0;
  (async () => {
    while (chorro && n === vuelta) {
      try { const [x] = await det.detect(v), c = x ? M.codigo(x.rawValue) : ''; if (c && c === antes && !E.modal && (c !== hecho || performance.now() - cuando > 4000)) { hecho = c; cuando = performance.now(); await alLeer(c); } antes = c; } catch (e) { /* fotograma sin preparar */ }
      await new Promise((ok) => setTimeout(ok, 180));
    }
  })();
}
function apagarCamara() { vuelta++; if (chorro) chorro.getTracks().forEach((t) => t.stop()); chorro = null; E.esc.camara = false; }
const botonCamara = () => { const b = $('[data-a=camaraCodigo] span'); if (b) b.textContent = E.esc.camara ? 'Cerrar cámara' : 'Usar la cámara'; };

/* ---------- editor ---------- */
const BASE = () => ({ nombre: '', tipo: 'libro', fmt: 'f', plat: '', autor: '', orden: '', editorial: '', genero: '', pub: '', adq: M.hoy(), codigo: '', pags: 0, alto: 0, ancho: 0, grosor: 0, estA: false, estG: false, color: '', colorM: false, foto: '', lomo: '', donde: '', notas: '', ajeno: false, duda: false, num: '', edic: '', bgg: 0, src: '', srcF: '' });
function abrirEditor(id, d, quien, b) {
  const r = id && DB.uno(id), p = r && DB.prestamo(id), ini = BASE();
  if (r) for (const k of Object.keys(ini)) ini[k] = r.d[k] !== undefined ? structuredClone(r.d[k]) : k === 'adq' ? '' : ini[k];
  const q = p && p.d.entra ? p.d.quien : '', pv = (p && p.d.entra && p.d.prev) || '';
  if (!r && !DB.ajustes().tipos.some((t) => t.id === ini.tipo)) ini.tipo = DB.ajustes().tipos[0].id;
  E.ed = { id: r ? id : null, d: { ...ini, ...(d || {}) }, quien: quien || q, prev: pv, mano: new Set(b ? b.mano : r ? M.corregidos(r) : []), orig: JSON.stringify([ini, q, pv]) }; if (b) E.ed.prev = b.prev; ir('editor');
}
let relojB;
function apuntar() { clearTimeout(relojB); relojB = setTimeout(guardarBorrador, 600); }
/* Buscar por el título. Solo en fichas nuevas se busca sin pulsar el botón */
let relojS, vezS = 0;
const pintarSug = () => { if (E.ed && E.ruta.p === 'editor') trozo('#ed-sug', V.sugiere(E.ed)); };
function sugAuto() {
  clearTimeout(relojS); const ed = E.ed, g = ed && ed.sug; if (!ed || ed.id || ed.d.codigo || !Catalogo.fuente(ed.d) || (g && (g.puesto || g.trae || g.no))) return;
  relojS = setTimeout(() => { const t = ed.d.nombre.trim(); if (E.ed === ed && t.length > 2 && navigator.onLine && !(ed.sug && ed.sug.de === t)) buscarTitulo(); }, 800);
}
async function buscarTitulo() {
  const ed = E.ed, de = ed.d.nombre.trim(), n = ++vezS, sigue = () => n === vezS && E.ed === ed; if (!de) { ed.sug = { error: 'Escribe antes el título' }; pintarSug(); return; }
  ed.sug = { carga: true, de }; pintarSug();
  try { const l = await Catalogo.porTitulo(ed.d); if (sigue()) ed.sug = { de, l }; } catch (e) { if (sigue()) ed.sug = { de, error: e.message }; }
  if (sigue()) pintarSug();
}
const guardarBorrador = () => { if (sucio()) DB.borrador.guardar({ id: E.ed.id, d: E.ed.d, quien: E.ed.quien, prev: E.ed.prev, mano: [...E.ed.mano] }); };
const pubDe = (v) => { v = v.trim(); let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v); if (m) v = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; else if ((m = /^(\d{1,2})[/.-](\d{4})$/.exec(v))) v = `${m[2]}-${m[1].padStart(2, '0')}`; return M.pub(v); };
function pintarFoto(k) { const d = E.ed.d; trozo(`#ed-${k}`, V.ponFoto(k, d[k], k === 'foto' ? 'Portada' : 'Foto del lomo (opcional)')); trozo('#ed-color', `<span class="rotulo">Color del lomo</span>${V.edColor(d)}`); }
const pintarMed = () => trozo('#ed-med', `<span class="rotulo">Medidas</span>${V.edMed(E.ed.d)}`);
async function ponerFoto(blob, recorte) {
  const ed = E.ed, k = E.foto; if (!blob || !ed) return;
  try {
    if (recorte || k === 'lomo') blob = await recortar(blob, k === 'lomo' ? (ed.d.grosor || 2) / (ed.d.alto || 21) : (ed.d.ancho || 14) / (ed.d.alto || 21), k); if (!blob || E.ed !== ed) return;
    ed.d[k] = await DB.ponerFoto(blob); if (k === 'foto') ed.mano.add('foto'); if (!ed.d.colorM) ed.d.color = await DB.colorDe(ed.d.lomo || ed.d.foto); pintarFoto(k); apuntar();
  } catch (e) { aviso('No se ha podido leer la imagen'); }
}
// Foto de la portada sin pasar por el editor
async function fotoDirecta(id, f) {
  const r = DB.uno(id); if (!r) return;
  try {
    const b = await recortar(f, (r.d.ancho || 14) / (r.d.alto || 21), 'foto'), y = DB.uno(id); if (!b || !y) return;
    const n = { foto: await DB.ponerFoto(b), man: [...new Set([...M.corregidos(y), 'foto'])] }; if (!y.d.colorM && !y.d.lomo) n.color = await DB.colorDe(n.foto);
    await DB.cambiar(id, 'objeto', n); if (E.ruta.p === 'escanear') pintarTanda(); else repintar(); aviso('Foto guardada');
  } catch (e) { aviso('No se ha podido leer la imagen'); }
}
/* Recortar: el marco tiene la proporción del objeto; la foto se mueve, se amplía y se gira */
async function recortar(blob, prop, k) {
  let img = await createImageBitmap(blob, { imageOrientation: 'from-image' }), giro = 0;
  const maxH = Math.min(innerHeight * 0.46, 420), maxW = Math.min(innerWidth - 76, 340); let W = Math.max(k === 'lomo' ? 26 : 60, maxH * prop), H = W / prop; if (W > maxW) { W = maxW; H = W / prop; } if (H > maxH) { H = maxH; W = H * prop; }
  const fin = abrirModal(`<h2>${k === 'lomo' ? 'Encaja el lomo en el marco' : 'Encaja la portada en el marco'}</h2><p class="nota-pie">Mueve la foto con un dedo y amplíala con dos.</p><div class="marco" id="marco"><canvas id="lienzo"></canvas></div><label class="zoom">${ico('magnifying-glass-plus')}<input type="range" id="zoom" min="1" max="12" step="0.02" value="1" aria-label="Ampliación"></label><div class="ops">${V.btn('modal', 'check', 'Usar así', 'pri', 'ok')}${V.btn('girar', 'arrow-counter-clockwise', 'Girar', 'sec')}</div>`);
  const m = $('#marco'), c = $('#lienzo'), barra = $('#zoom'), dedos = new Map(); let x = 0, y = 0, z = 1, s0 = 1;
  m.style.width = `${W}px`; m.style.height = `${H}px`;
  const pon = () => { const s = s0 * z; x = Math.min(0, Math.max(W - c.width * s, x)); y = Math.min(0, Math.max(H - c.height * s, y)); c.style.transform = `translate(${x}px,${y}px) scale(${s})`; barra.value = z; };
  const amplia = (nz, fx, fy) => { nz = Math.min(12, Math.max(1, nz)); const r = nz / z; x = fx - (fx - x) * r; y = fy - (fy - y) * r; z = nz; pon(); };
  const dibuja = () => { const q = Math.min(1, 1800 / Math.max(img.width, img.height)), a = Math.round(img.width * q), b = Math.round(img.height * q), g = c.getContext('2d'); c.width = giro % 2 ? b : a; c.height = giro % 2 ? a : b; g.translate(c.width / 2, c.height / 2); g.rotate(-giro * Math.PI / 2); g.drawImage(img, -a / 2, -b / 2, a, b); s0 = Math.max(W / c.width, H / c.height); z = 1; x = (W - c.width * s0) / 2; y = (H - c.height * s0) / 2; pon(); };
  E.modal.girar = () => { giro = (giro + 1) % 4; dibuja(); };
  m.addEventListener('pointerdown', (ev) => { ev.preventDefault(); try { m.setPointerCapture(ev.pointerId); } catch (e) { /* da igual */ } dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); });
  m.addEventListener('pointermove', (ev) => { const p = dedos.get(ev.pointerId); if (!p) return; const medio = () => { const [a, b] = [...dedos.values()], r = m.getBoundingClientRect(); return [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
    if (dedos.size === 2) { const a = medio(); dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); const b = medio(); x += b[0] - a[0]; y += b[1] - a[1]; amplia(z * b[2] / (a[2] || 1), b[0], b[1]); } else { x += ev.clientX - p[0]; y += ev.clientY - p[1]; dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); pon(); } });
  for (const t of ['pointerup', 'pointercancel']) m.addEventListener(t, (ev) => dedos.delete(ev.pointerId));
  barra.addEventListener('input', () => amplia(Number(barra.value), W / 2, H / 2)); dibuja();
  const ok = await fin; img.close(); if (ok !== 'ok') return null;
  const s = s0 * z, sal = document.createElement('canvas'); sal.height = Math.round(Math.min(900, Math.max(300, H / s))); sal.width = Math.max(8, Math.round(sal.height * prop));
  sal.getContext('2d').drawImage(c, -x / s, -y / s, W / s, H / s, 0, 0, sal.width, sal.height);
  return new Promise((r) => sal.toBlob(r, 'image/jpeg', 0.88));
}
/* Pegar: primero el portapapeles; si el navegador no deja, una zona donde mantener pulsado */
async function pegar() {
  let items = null; try { items = navigator.clipboard && navigator.clipboard.read ? await navigator.clipboard.read() : null; } catch (e) { items = null; }
  for (const i of items || []) { const t = i.types.find((x) => x.startsWith('image/')); if (t) { ponerFoto(await i.getType(t)); return; } }
  for (const i of items || []) if (i.types.includes('text/plain')) { const u = (await (await i.getType('text/plain')).text()).trim(); if (/^https:\/\/\S+$/i.test(u)) { desdeEnlace(u); return; } }
  await abrirModal(`<h2>Pega aquí la imagen</h2><p>Mantén pulsado en el recuadro y elige «Pegar». Vale una imagen copiada o su enlace.</p><div id="zona" class="zona-pegar" contenteditable="true" role="textbox" aria-label="Zona para pegar"></div><div class="ops">${V.btn('modal', '', 'Cancelar', 'sec', '')}</div>`);
}
async function desdeEnlace(u) { aviso('Descargando la imagen…'); const b = await Catalogo.bajarFoto(u); if (b) ponerFoto(b); else aviso('Esa web no deja leer la imagen por su enlace. Mantén pulsada la imagen, elige «Copiar imagen» y pégala aquí'); }
document.addEventListener('paste', (ev) => {
  const zona = ev.target.closest && ev.target.closest('#zona'); if (!E.ed) return;
  const D = ev.clipboardData, f = [...D.files].find((x) => x.type.startsWith('image/')), u = D.getData('text/plain').trim(); if (!f && !zona) return;
  ev.preventDefault(); if (!f && !/^https:\/\/\S+$/i.test(u)) { aviso('Eso no es una imagen ni su enlace'); return; }
  const sigue = () => (f ? ponerFoto(f) : desdeEnlace(u)); if (zona && E.modal) { E.modal.con(''); setTimeout(sigue, 60); } else sigue();
});

/* ---------- acciones ---------- */
const guardaL = () => DB.guardarLocal();
const pideQuien = (t, si) => preguntar(`<h2>${t}</h2><label class="campo"><span>¿A quién?</span><input id="p-quien" maxlength="80" list="lq" autocomplete="off"></label><label class="campo"><span>¿Cuándo?</span><input id="p-fecha" type="date" value="${M.hoy()}" max="${M.hoy()}"></label><label class="campo"><span>Tiene que volver el (opcional)</span><input id="p-prev" type="date" min="${M.hoy()}"></label><datalist id="lq">${[...new Set(DB.todos('prestamo').map((p) => p.d.quien).filter(Boolean))].map((x) => `<option value="${M.esc(x)}">`).join('')}</datalist>`, si, ['p-quien', 'p-fecha', 'p-prev']);
const A = {
  tab(x) { E.lomo = ''; if (x === E.ruta.p) { scrollTo(0, 0); return; } if (x === 'biblioteca') atras(); else if (E.ruta.p === 'biblioteca') ir(x); else sustituir(x); },
  atras, ir: (x) => ir(x), ficha: (x) => ir('ficha', x), modal: (x) => E.modal && E.modal.con(x), modalVale: () => E.modal && E.modal.vale && E.modal.vale(), girar: () => E.modal && E.modal.girar && E.modal.girar(),
  /* biblioteca */
  tipo(x) { E.f.tipo = x; E.lomo = ''; repintar(); },
  sentido() { L.baja = !L.baja; guardaL(); repintar(); },
  vista(x) { L.vista = x; E.lomo = ''; guardaL(); repintar(); },
  juntos() { L.juntos[L.orden] = !L.juntos[L.orden]; guardaL(); repintar(); },
  nCar(x) { L.nCar = Number(x); guardaL(); repintar(); },
  async cfgCar(x) { await abrirModal(`<h2>Carrusel ${Number(x) + 1}</h2><div id="cfg-car">${V.cfgCar(Number(x))}</div><div class="ops">${V.btn('modal', '', 'Listo', 'pri', '')}</div>`, 'hoja'); repintar(); },
  carT(x) { const [i, t] = x.split('|'); L.car[Number(i)].t = t; guardaL(); trozo('#cfg-car', V.cfgCar(Number(i))); },
  carO(x) { const [i, o] = x.split('|'); L.car[Number(i)].o = o; guardaL(); trozo('#cfg-car', V.cfgCar(Number(i))); },
  barajar() { Carrusel.barajar(); repintar(); },
  escala() { L.escala = L.escala % 3 + 1; guardaL(); repintar(); },
  lomo(x) { if (E.lomo === x) { ir('ficha', x); return; } const a = $('.lomo.sube'); if (a) a.classList.remove('sube'); const b = $(`.lomo[data-x="${x}"]`); if (b) b.classList.add('sube'); E.lomo = x; ponerTira(); },
  bajarLomo() { const a = $('.lomo.sube'); if (a) a.classList.remove('sube'); E.lomo = ''; ponerTira(); },
  async filtros() { await abrirModal(`<h2>Filtros</h2><div id="lf">${V.listaFiltros(E.f)}</div><div class="ops">${V.btn('modal', '', 'Ver la biblioteca', 'pri', '')}${V.btn('limpiarF', '', 'Quitar todos', 'txt')}</div>`, 'hoja'); repintar(); },
  filtro(x) { const i = x.indexOf('|'), k = x.slice(0, i), v = x.slice(i + 1); E.f[k] = E.f[k] === v ? '' : v; if (k === 'quien' && v && !E.f.leido) E.f.leido = 'si'; trozo('#lf', V.listaFiltros(E.f)); },
  limpiarF() { E.f = { ...V.FILTROS0(), q: E.f.q, tipo: E.f.tipo }; trozo('#lf', V.listaFiltros(E.f)); },
  quitarFiltro(x) { E.f[x] = V.FILTROS0()[x]; if (x === 'leido') E.f.quien = ''; repintar(); },
  quitarFiltros() { E.f = V.FILTROS0(); pintar(); },
  fotoPista(x) { if (chorro) { apagarCamara(); if ($('#visor')) $('#visor').hidden = true; botonCamara(); } E.fotoDe = x; $('#f-camara').click(); },
  porCompletar() { if (L.vista !== 'lista') { L.vista = 'lista'; guardaL(); } E.f = { ...V.FILTROS0(), falta: true }; pintar(); },
  async grupo(x) { const g = M.agrupar(V.filtrar(E.f), L.orden, DB.ajustes().tipos).find((y) => y.k === x); if (!g || (await abrirModal(V.hojaGrupo(g))) !== 'ver') return; E.f.grupo = { campo: L.orden, k: g.k, n: g.n }; E.lomo = ''; pintar(); },
  async nuevo() {
    const op = (x, i, t, s) => `<button class="menu-op" data-a="modal" data-x="${x}"><span class="cuadro">${ico(i)}</span><span><b>${t}</b><small>${s}</small></span></button>`;
    const r = await abrirModal(`<h2>Añadir</h2>${op('esc', 'barcode', 'Escanear códigos', 'Con el lector o con la cámara, uno tras otro')}${op('mano', 'pencil-simple', 'A mano', 'Para lo que no tiene código o está en digital')}`, 'hoja');
    if (r === 'esc') A.irEscanear(); else if (r === 'mano') abrirEditor(null);
  },
  irEscanear() { E.esc = { l: [], camara: false }; ir('escanear'); },
  seguirBorrador() { const b = DB.borrador.leer(); if (b) abrirEditor(b.id, b.d, b.quien, b); },
  async tirarBorrador() { if (await confirmar('¿Descartar la ficha a medias?', 'No se puede recuperar.', 'Descartar')) { DB.borrador.borrar(); repintar(); } },
  /* escanear */
  camaraCodigo() { if (chorro) { apagarCamara(); $('#visor').hidden = true; botonCamara(); enfocar(); return null; } return encenderCamara(); },
  async codigoMano() { const v = await preguntar('<h2>Escribe el código</h2><label class="campo"><span>Las cifras de debajo de las barras, o el ISBN</span><input id="c-mano" inputmode="numeric" maxlength="20" autocomplete="off"></label>', 'Añadir', ['c-mano']); if (v && v[0]) alLeer(v[0]); },
  tipoEsc(x) { L.tipoEsc = x; guardaL(); repintar(); }, adqEsc(x) { L.adqEsc = x; guardaL(); repintar(); }, platEsc(x) { L.platEsc = L.platEsc === x ? '' : x; guardaL(); repintar(); },
  async otroEjemplar(x) { const r = DB.uno(x); if (!r) return; E.esc.l = E.esc.l.filter((y) => !(y.rep && y.id === x)); const id = M.nuevoId(), { l1, l2, notas, borrado, ajeno, num, f1, f2, n1, n2, ...d } = r.d; await DB.cambiar(id, 'objeto', { ...d, adq: L.adqEsc === 'hoy' ? M.hoy() : '', l1: 4, l2: 4 }); E.esc.l.unshift({ id }); if (L.cola.includes(x)) Catalogo.encolar(id); pintarTanda(); },
  /* elegir edición o juego */
  async elegirEd(x) {
    const r = DB.uno(x); if (!r) return; const juego = DB.tipo(r.d.tipo).v === 'jugar', c = E.cand = { l: [], juego, carga: true, id: x };
    const p = abrirModal(V.hojaElegir(r, c), 'hoja'), sigue = () => E.cand === c && E.modal, pon = () => { if (sigue()) trozo('#cands', V.candidatas(c)); };
    (async () => { try { if (juego) c.l = (await Catalogo.juegos(r.d.codigo)).l; else { if (M.esLibro(r.d.codigo)) c.l = (await Catalogo.ediciones(r.d.codigo)).l; if (c.l.length < 2 && !r.d.duda && r.d.nombre) await A.masEd(); } } catch (e) { c.error = e.message; } c.carga = false; pon(); })();
    const v = await p; if (E.cand === c) E.cand = null;
    if (/^c\d+$/.test(v)) { const e = c.l[Number(v.slice(1))]; if (!e) return; const y = DB.uno(x); if (!y) return;
      const ch = M.corregidos(y).filter((k) => (k === 'foto' ? e.fotos.length && !e.exacta : e[k] && String(e[k]) !== String(y.d[k]))); let todo = false; // lo vuestro manda, salvo que digáis otra cosa
      if (ch.length) { const z = await dialogo('¿Dejo vuestras correcciones?', `Habíais cambiado a mano: ${ch.map((k) => M.CORR[k]).join(', ')}.`, [['no', 'Dejarlas como están', 'pri'], ['si', 'Cambiarlas también', 'sec'], ['', 'Cancelar', 'txt']]); if (!z) return; todo = z === 'si'; }
      aviso('Poniendo los datos…', 60000); await Catalogo.elegir(x, e, todo); aviso('Datos cambiados'); llegaron(); }
    else if (v === 'deja') { Catalogo.quita(x); Catalogo.estado.delete(x); await DB.cambiar(x, 'objeto', { duda: false }); llegaron(); } else if (v === 'mano') A.ponerTitulo(x);
  },
  async masEd() { const c = E.cand, r = c && DB.uno(c.id); if (!r) return; c.mas = true; c.carga = true; c.error = ''; trozo('#cands', V.candidatas(c)); try { const k = (e) => [M.plano(e.editorial), e.pub.slice(0, 4), e.pags].join('|'), hay = new Set(c.l.map(k)); c.l = [...c.l, ...(await Catalogo.otrasEdiciones(r.d)).filter((e) => !hay.has(k(e))).map((e) => ({ ...e, exacta: false }))]; } catch (e) { c.error = e.message; } c.carga = false; if (E.cand === c) trozo('#cands', V.candidatas(c)); },
  async buscaJuego() { const c = E.cand, q = $('#q-juego'), r = c && DB.uno(c.id); if (!r || !q || !q.value.trim()) return; q.blur(); c.carga = true; c.error = ''; c.l = []; trozo('#cands', V.candidatas(c)); try { c.l = (await Catalogo.juegos(r.d.codigo, q.value.trim())).l; if (!c.l.length) c.error = 'No sale ninguno. Prueba con el título en inglés o ponlo tú.'; } catch (e) { c.error = e.message; } c.carga = false; if (E.cand === c) trozo('#cands', V.candidatas(c)); },
  async ponerTitulo(x) {
    const r = DB.uno(x); if (!r) return; const rev = r.d.tipo === 'revista', f = (i, t, v, m) => `<label class="campo"><span>${t}</span><input id="${i}" value="${M.esc(v)}" maxlength="${m}" autocomplete="off"></label>`;
    const v = await preguntar(`<h2>${rev ? 'Revista' : 'Poner el título'}</h2>${f('t-tit', 'Título', r.d.nombre || '', 200)}${rev ? f('t-num', 'Número o fecha (512, enero de 2026…)', r.d.num || '', 40) : ''}`, 'Guardar', rev ? ['t-tit', 't-num'] : ['t-tit']); if (!v) return;
    if (!v[0]) { aviso('Falta el título'); return; }
    Catalogo.quita(x); Catalogo.estado.delete(x); await DB.cambiar(x, 'objeto', { nombre: v[0], duda: false, man: [...new Set([...M.corregidos(r), 'nombre'])], ...(rev ? { num: v[1] } : {}) }); llegaron();
  },
  porElegir() { E.f = { ...V.FILTROS0(), duda: true }; if (L.vista === 'carrusel' || L.vista === 'lomos') L.vista = 'lista'; pintar(); },
  repasar() {
    if (!Sync.lista()) { aviso('Hay que conectar antes la hoja de Google'); return; } if (L.script < 2) { aviso('Falta poner el Codigo.gs nuevo en la hoja'); return; }
    if (!L.rev.length) L.rev = DB.biblioteca().filter((r) => M.esLibro(r.d.codigo)).map((r) => r.id); L.visto = 2; guardaL(); Catalogo.repasar(); repintar();
  },
  noRepasar() { L.visto = 2; guardaL(); repintar(); aviso('Puedes hacerlo cuando quieras en Ajustes'); },
  rebuscar(x) { Catalogo.encolar(x); repintar(); },
  /* ficha */
  // Estado, fecha y nota: se repinta solo lo de debajo de la barra. Repintar la ficha entera hacía parpadear la pantalla
  async leido(x) {
    const [n, v] = x.split('|'), r = act(); if (!r) return;
    await DB.cambiar(r.id, 'objeto', { ['l' + n]: Number(v) }); pieDe(r.id, n); // la fecha y la nota se guardan aunque no se vean
  },
  async nota(x) { const [n, k] = x.split('|'), r = act(); if (!r) return; await DB.cambiar(r.id, 'objeto', { ['n' + n]: r.d['n' + n] === Number(k) ? 0 : Number(k) }); pieDe(r.id, n); },
  ponerFin(n) { const r = act(); if (!r) return; pieDe(r.id, n, true); const i = $(`[data-fin="${n}"]`); if (i) i.focus(); },
  async ponerPrev(x) {
    const p = DB.uno(x); if (!p) return; const v = await preguntar(`<h2>${p.d.entra ? 'Hay que devolverlo el' : 'Tiene que volver el'}</h2><label class="campo"><span>Fecha. Déjala vacía para quitarla</span><input id="p-prev" type="date" value="${M.esc(p.d.prev || '')}"></label>`, 'Guardar', ['p-prev']);
    if (v) { await DB.cambiar(x, 'prestamo', { prev: M.fechaVale(v[0]) ? v[0] : '' }); repintar(); }
  },
  verAtrasados() { E.seg = DB.atrasados()[0] && DB.atrasados()[0].d.entra ? 'dentro' : 'fuera'; if (E.ruta.p === 'biblioteca') ir('prestamos'); else repintar(); },
  async buscaPortada() {
    const ed = E.ed, c = { l: [], carga: true }; if (!ed) return; const p = abrirModal(`<h2>Elige la portada</h2><div id="caras">${V.caras(c)}</div><div class="ops">${V.btn('modal', '', 'Cancelar', 'sec', '')}</div>`, 'hoja'), m = E.modal;
    (async () => { try { c.l = await Catalogo.portadas(ed.d); } catch (e) { c.error = e.message; } c.carga = false; if (E.modal === m) trozo('#caras', V.caras(c)); })();
    const v = await p; if (!/^p\d+$/.test(v) || E.ed !== ed) return; aviso('Descargando la portada…', 60000);
    for (const u of c.l[Number(v.slice(1))].fotos) { const b = await Catalogo.bajarFoto(u); if (!b) continue; E.foto = 'foto'; await ponerFoto(b); aviso('Portada puesta'); return; }
    aviso('No se ha podido descargar esa portada');
  },
  verFoto: (x) => abrirModal(`<button class="ver-foto" data-a="modal" data-x="" aria-label="Cerrar"><img data-foto="${M.esc(x)}" alt=""></button>`, 'grande'),
  editar: () => abrirEditor(E.ruta.id), medir() { abrirEditor(E.ruta.id); const n = $('#ed-med'); if (n) { n.scrollIntoView({ block: 'center' }); n.querySelector('input').focus({ preventScroll: true }); } },
  async prestar(x) {
    const r = DB.uno(x); if (!r || DB.prestamo(x)) return; const v = await pideQuien(`Prestar «${M.esc(M.titulo(r.d))}»`, 'Prestar'); if (!v) return;
    if (!v[0]) { aviso('Falta poner a quién'); return; }
    await DB.cambiar(M.nuevoId(), 'prestamo', { de: x, quien: v[0], desde: v[1], prev: v[2], hasta: '', entra: false }); repintar(); aviso(`Prestado a ${v[0]}`);
  },
  async devuelto(x) {
    const p = DB.uno(x); if (!p) return; const r = DB.uno(p.d.de);
    if (!await confirmar(p.d.entra ? '¿Lo habéis devuelto?' : '¿Os lo han devuelto?', `${r ? `«${M.titulo(r.d)}» ` : ''}${p.d.entra ? 'saldrá de la biblioteca y quedará en el historial.' : 'vuelve a estar en casa.'}`, 'Sí')) return;
    await DB.cambiar(x, 'prestamo', { hasta: M.hoy() }); repintar(); aviso('Apuntado');
  },
  /* préstamos */
  segPre(x) { E.seg = x; repintar(); },
  async nuevoPrestamo() {
    if (E.seg === 'dentro') { abrirEditor(null, { ajeno: true }); return; }
    const p = abrirModal(`<h2>¿Qué prestáis?</h2><p class="nota-pie">Lee su código o búscalo.</p><div class="buscador sep">${ico('magnifying-glass')}<input type="search" id="q-elige" placeholder="Título o autor" autocomplete="off" aria-label="Buscar"></div><div id="elige">${V.elegir('')}</div>`, 'hoja elige'); E.elegir = true;
    const id = await p; if (id) A.prestar(id);
  },
  /* métricas */
  tipoMet(x) { E.tipoMet = x; E.todosMet = false; repintar(); }, quienMet(x) { L.quienMet = x; guardaL(); repintar(); }, todosMet() { E.todosMet = true; repintar(); },
  async verGrupo(x) { const b = DB.biblioteca().filter((r) => !r.d.ajeno && (!E.tipoMet || r.d.tipo === E.tipoMet)), vj = b.filter((r) => DB.esVideo(r.d)), c = L.met === 'plat' && !vj.length ? 'tipo' : L.met, g = M.agrupar(c === 'plat' ? vj : b, c, DB.ajustes()[c === 'plat' ? 'plats' : 'tipos']).find((y) => y.k === x); if (!g) return; if ((await abrirModal(V.hojaGrupo(g))) !== 'ver') return; E.f = { ...V.FILTROS0(), tipo: c === 'tipo' ? x : E.tipoMet, plat: c === 'plat' ? x || '-' : '', grupo: c === 'tipo' || c === 'plat' ? null : { campo: c, k: x, n: g.n } }; atras(); },
  /* editor */
  sugBuscar() { clearTimeout(relojS); const i = $('[data-c=nombre]'); if (i) i.blur(); return buscarTitulo(); },
  sugMas() { E.ed.sug.todos = true; pintarSug(); },
  sugCerrar() { vezS++; E.ed.sug = { no: true }; pintarSug(); },
  async sugElegir(x) {
    const ed = E.ed, g = ed.sug, e0 = g && g.l && g.l[Number(x)]; if (!e0) return; const n = ++vezS, antes = structuredClone(ed.d); ed.sug = { trae: true }; pintarSug();
    try {
      const e = await Catalogo.detalle(e0), c = M.codigo(e.isbn), no = [...ed.mano].filter((k) => k !== 'nombre'), m = { ...(await Catalogo.completar({ ...antes, man: no }, e)), nombre: e.nombre }; if (n !== vezS || E.ed !== ed) return;
      if (c && !antes.codigo && antes.fmt !== 'd') m.codigo = c;
      const d = ed.d, puesto = {}; for (const [k, v] of Object.entries(m)) if (JSON.stringify(d[k]) === JSON.stringify(antes[k])) { d[k] = v; puesto[k] = v; } // lo escrito mientras tanto se respeta
      const mn = ed.mano.has('nombre'); ed.mano.delete('nombre'); ed.sug = { puesto, antes, mn, src: e.src, sinFoto: !d.foto, l: g.l, de: g.de }; repintar(); apuntar();
    } catch (err) { if (n === vezS && E.ed === ed) { ed.sug = { ...g, l: g.l }; pintarSug(); aviso(err.message); } }
  },
  sugDeshacer() {
    const ed = E.ed, g = ed.sug; if (!g || !g.puesto) return; for (const [k, v] of Object.entries(g.puesto)) if (JSON.stringify(ed.d[k]) === JSON.stringify(v)) ed.d[k] = g.antes[k];
    if (g.mn) ed.mano.add('nombre'); ed.sug = { l: g.l, de: g.de }; repintar(); apuntar();
  },
  edTipo(x) { const d = E.ed.d; if (d.tipo !== x) { vezS++; E.ed.sug = null; } d.tipo = x; if (d.estA) { d.alto = d.ancho = 0; } if (d.estG) d.grosor = 0; A.encajar(); repintar(); apuntar(); sugAuto(); },
  edFmt(x) { const ed = E.ed; ed.d.fmt = x; ed.antes = ''; if (x === 'd') { ed.d.ajeno = false; } A.encajar(); repintar(); apuntar(); },
  // El formato y las medidas estimadas siguen a la plataforma
  encajar() {
    const ed = E.ed, d = ed.d, p = DB.plat(d);
    if (p && !(d.fmt === 'd' ? p.d : p.f)) { ed.antes = d.fmt; d.fmt = d.fmt === 'd' ? 'f' : 'd'; if (d.fmt === 'd') d.ajeno = false; } else if (ed.antes && (!p || (ed.antes === 'd' ? p.d : p.f))) { d.fmt = ed.antes; ed.antes = ''; }
    if (p) Object.assign(d, DB.estimar(d));
  },
  edPlat(x) { const d = E.ed.d; d.plat = d.plat === x ? '' : x; if (!d.plat) { if (d.estA) d.alto = d.ancho = 0; if (d.estG) d.grosor = 0; } A.encajar(); repintar(); apuntar(); },
  async edPlatNueva() { const ed = E.ed, id = await A.edPlatLista(''); if (!id || E.ed !== ed) return; ed.d.plat = id; A.encajar(); repintar(); apuntar(); },
  medPlat() { const d = E.ed.d; d.estA = d.estG = true; for (const k of ['alto', 'grosor']) E.ed.mano.delete(k); Object.assign(d, DB.estimar(d)); pintarMed(); apuntar(); },
  // Desde la ficha, para los que aún no la tienen
  async ponPlat(x) {
    const r = act(), p = DB.ajustes().plats.find((y) => y.id === x); if (!r || !p) return; const n = { plat: x, fmt: (r.d.fmt === 'd' ? p.d : p.f) ? r.d.fmt : p.f ? 'f' : 'd' };
    await DB.cambiar(r.id, 'objeto', { ...n, ...DB.estimar({ ...r.d, ...n }) }); repintar(); aviso(`${p.n} · ${n.fmt === 'd' ? 'Digital' : 'Físico'}`);
  },
  edAjeno() { E.ed.d.ajeno = !E.ed.d.ajeno; repintar(); apuntar(); },
  formato(x) { const d = E.ed.d, f = M.FORMATOS[DB.tipo(d.tipo).v][Number(x)]; d.alto = f[1]; d.ancho = f[2]; d.estA = false; E.ed.mano.add('alto'); if (!d.grosor || d.estG) { d.grosor = DB.tipo(d.tipo).v === 'leer' && d.pags ? M.grosorDe(d.pags) : f[3]; d.estG = true; } pintarMed(); apuntar(); },
  edColor(x) { E.ed.d.color = x; E.ed.d.colorM = true; trozo('#ed-color', `<span class="rotulo">Color del lomo</span>${V.edColor(E.ed.d)}`); apuntar(); },
  async colorFoto() { const d = E.ed.d; d.color = await DB.colorDe(d.lomo || d.foto); d.colorM = false; trozo('#ed-color', `<span class="rotulo">Color del lomo</span>${V.edColor(d)}`); apuntar(); },
  camara(x) { E.fotoDe = ''; E.foto = x; $('#f-camara').click(); }, galeria(x) { E.foto = x; $('#f-galeria').click(); }, pegar(x) { E.foto = x; return pegar(); },
  async recortar(x) { E.foto = x; const f = await DB.foto(E.ed.d[x]); if (f) ponerFoto(f.blob, true); },
  quitarFoto(x) { const d = E.ed.d; d[x] = ''; if (x === 'foto') E.ed.mano.add('foto'); if (!d.colorM && !d.foto && !d.lomo) d.color = ''; pintarFoto(x); apuntar(); },
  async edBuscar() {
    const ed = E.ed, d = ed.d, i = $('[data-c=codigo]'); if (i && i.value && M.codigo(i.value)) d.codigo = M.codigo(i.value); const c = M.codigo(d.codigo);
    if (!c) { aviso(d.codigo ? 'Ese código no es válido: falta o sobra alguna cifra' : 'Escribe o lee antes el código'); return; }
    if (!ed.id && !M.esLibro(c) && DB.tipo(d.tipo).v === 'leer' && !d.nombre) { const t = DB.ajustes().tipos.find((x) => x.id === L.tipoEsc); if (t) d.tipo = t.id; }
    aviso('Buscando los datos…', 60000);
    try { const x = await Catalogo.buscar(c, d.tipo), r = x.lejos ? {} : x.l[0]; if (E.ed !== ed) return; if (x.duda) d.duda = true; if (!x.l.length) { repintar(); aviso('No aparece en los catálogos. Rellénalo a mano'); return; } const n = await Catalogo.completar({ ...d, man: [...ed.mano] }, r); if (E.ed !== ed) return; Object.assign(d, n); repintar(); apuntar(); aviso(x.duda ? 'Hay varias posibles: al guardar podrás elegir la vuestra' : Object.keys(n).length ? 'Datos puestos' : 'No hay datos nuevos'); } catch (e) { if (E.ed === ed) { repintar(); aviso(e.message); } }
  },
  async guardar() {
    if (E.ed.sug && E.ed.sug.trae) { aviso('Un momento: estoy trayendo los datos'); return; }
    const { id, d, quien, prev, mano } = E.ed; d.nombre = d.nombre.trim(); const c = d.codigo ? M.codigo(d.codigo) : '';
    if (d.codigo && !c) { aviso('El código no es válido: falta o sobra alguna cifra'); return; }
    if (!d.nombre && !c) { aviso('Falta el título'); return; }
    if (d.ajeno && !quien.trim()) { aviso('Falta poner quién os lo ha prestado'); return; }
    const n = { ...d, codigo: c, man: id || c ? [...mano] : [] }; for (const k of ['autor', 'orden', 'genero', 'editorial', 'donde']) n[k] = n[k].trim();
    if (n.genero) { const g = DB.todos('objeto').find((r) => r.d.genero && M.plano(r.d.genero) === M.plano(n.genero)); if (g) n.genero = g.d.genero; } // «novela» y «Novela» van juntas
    if (!DB.plat(n)) n.plat = ''; Object.assign(n, DB.estimar(n)); if (!id) n.l1 = n.l2 = 4; const nid = id || M.nuevoId(), p = DB.prestamo(nid);
    await DB.cambiar(nid, 'objeto', n);
    if (d.ajeno) { if (p && p.d.entra) await DB.cambiar(p.id, 'prestamo', { quien: quien.trim(), prev }); else if (!p) await DB.cambiar(M.nuevoId(), 'prestamo', { de: nid, quien: quien.trim(), desde: d.adq || M.hoy(), prev, hasta: '', entra: true }); } else if (p && p.d.entra) await DB.cambiar(p.id, 'prestamo', { borrado: true });
    if (!n.nombre) Catalogo.encolar(nid); E.ed = { ...E.ed, orig: JSON.stringify([d, quien, prev]) }; cerrarEditor(); if (id) atras(); else sustituir('ficha', nid); aviso('Guardado');
  },
  async borrar() {
    const { id } = act() || {}; if (!id || !await confirmar('¿Borrar la ficha?', `Se quita de los dos móviles, con sus fotos y sus préstamos. Podéis recuperarla durante ${DB.DIAS_PAPELERA} días en Ajustes → Papelera.`, 'Borrar')) return;
    for (const p of DB.todos('prestamo')) if (p.d.de === id) await DB.cambiar(p.id, 'prestamo', { borrado: true });
    await DB.cambiar(id, 'objeto', { borrado: true }); E.lomo = ''; history.back(); aviso('Está en la papelera');
  },
  /* ajustes */
  tema(x) { L.tema = x; guardaL(); tema(); repintar(); }, soy(x) { L.quien = Number(x); guardaL(); trozo('#aj-quien', V.quien()); }, sonido() { L.sonido = !L.sonido; guardaL(); repintar(); if (L.sonido) pitido(true); },
  plInt(x) { const b = $(`#modal [data-a=plInt][data-x=${x}]`), on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); if (x === 'f') $('#pl-med').hidden = !on; },
  async edPlatLista(x) {
    const l = DB.ajustes().plats, p = l.find((y) => y.id === x), de = p ? DB.todos('objeto').filter((r) => r.d.plat === x && DB.esVideo(r.d)) : [], fis = de.filter((r) => r.d.fmt !== 'd').length, dig = de.length - fis; let v = null;
    const c = (k, t) => `<label class="campo"><span>${t} (cm)</span><input id="pl-${k}" inputmode="decimal" maxlength="5" autocomplete="off" value="${p && p[k] ? M.num(p[k]) : ''}"></label>`, on = (k) => !p || p[k];
    const q = abrirModal(`<h2>${p ? 'Cambiar la plataforma' : 'Plataforma nueva'}</h2><label class="campo"><span>Nombre</span><input id="pl-n" maxlength="30" value="${p ? M.esc(p.n) : ''}" autocomplete="off"></label>${V.inter('plInt', on('f'), 'Hay juegos físicos', '', 'f')}<div id="pl-med"${on('f') ? '' : ' hidden'}><span class="rotulo">Tamaño de la caja</span><div class="tres">${c('alto', 'Alto')}${c('ancho', 'Ancho')}${c('grosor', 'Grosor')}</div>${fis ? '<p class="nota-pie sep">Si lo cambias, se corrigen sus juegos con medidas estimadas (≈).</p>' : ''}</div>${V.inter('plInt', on('d'), 'Hay juegos digitales', '', 'd')}<div class="ops">${V.btn('modalVale', '', 'Guardar', 'pri')}${p && l.length > 1 ? (de.length ? `<p class="nota-pie">No se puede borrar: ${de.length === 1 ? 'la usa 1 juego' : `la usan ${de.length} juegos`}.</p>` : V.btn('modal', 'trash', 'Borrar', 'txt', 'borrar')) : ''}${V.btn('modal', '', 'Cancelar', 'sec', '')}</div>`);
    E.modal.vale = () => {
      const si = (k) => $(`#modal [data-a=plInt][data-x=${k}]`).getAttribute('aria-checked') === 'true', m = (k) => M.medida(parseFloat($(`#pl-${k}`).value.replace(',', '.')));
      v = { n: $('#pl-n').value.trim(), f: si('f'), d: si('d'), alto: 0, ancho: 0, grosor: 0 }; if (v.f) for (const k of ['alto', 'ancho', 'grosor']) v[k] = m(k);
      const mal = !v.n ? 'Falta el nombre' : l.some((y) => y.id !== x && M.plano(y.n) === M.plano(v.n)) ? 'Ya hay una plataforma con ese nombre' : !v.f && !v.d ? 'Tiene que haber juegos físicos, digitales o de los dos' : v.f && !(v.alto && v.ancho && v.grosor) ? 'Faltan medidas de la caja' : !v.f && fis ? `Hay ${M.plural(fis, 'juego físico', 'juegos físicos')} de esta plataforma` : !v.d && dig ? `Hay ${M.plural(dig, 'juego digital', 'juegos digitales')} de esta plataforma` : '';
      if (mal) { aviso(mal); return; } E.modal.con('ok');
    };
    const r = await q; if (!r) return ''; const id = p ? x : M.nuevoId();
    await DB.cambiar(DB.AJ, 'ajustes', { plats: r === 'borrar' ? l.filter((y) => y.id !== x) : p ? l.map((y) => (y.id === x ? { ...y, ...v } : y)) : [...l, { id, ...v }] });
    if (p && r === 'ok') for (const { id: i } of de) { const y = DB.uno(i); if (y && y.d.fmt !== 'd') await DB.cambiar(i, 'objeto', DB.estimar(y.d)); }
    if (E.ruta.p === 'ajustes') repintar(); return r === 'borrar' ? '' : id;
  },
  async edTipoLista(x) {
    const l = DB.ajustes().tipos, t = l.find((y) => y.id === x), usos = t ? DB.todos('objeto').filter((r) => r.d.tipo === x).length : 0; let v = null;
    const verbos = Object.entries(M.VERBOS).map(([k, y]) => `<option value="${k}"${t && t.v === k ? ' selected' : ''}>${y.n}: ${y.est.filter(Boolean).join(', ')}</option>`).join('');
    const p = abrirModal(`<h2>${t ? 'Cambiar el tipo' : 'Tipo nuevo'}</h2><label class="campo"><span>Nombre, en plural</span><input id="t-n" maxlength="40" value="${t ? M.esc(t.n) : ''}" autocomplete="off"></label><label class="campo"><span>Estados</span><span class="sel"><select id="t-v">${verbos}</select>${ico('caret-down')}</span></label><div class="ops">${V.btn('modalVale', '', 'Guardar', 'pri')}${t && l.length > 1 ? (usos ? `<p class="nota-pie">No se puede borrar: lo usan ${usos}.</p>` : V.btn('modal', 'trash', 'Borrar', 'txt', 'borrar')) : ''}${V.btn('modal', '', 'Cancelar', 'sec', '')}</div>`);
    E.modal.vale = () => { v = { n: $('#t-n').value.trim(), v: $('#t-v').value }; if (!v.n) { aviso('Falta el nombre'); return; } E.modal.con('ok'); };
    const r = await p; if (!r) return;
    await DB.cambiar(DB.AJ, 'ajustes', { tipos: r === 'borrar' ? l.filter((y) => y.id !== x) : t ? l.map((y) => (y.id === x ? { ...y, ...v } : y)) : [...l, { id: M.nuevoId(), ...v }] }); repintar();
  },
  async sincronizar() { if (!Sync.lista()) { aviso(L.url ? 'Falta la clave' : 'Falta la URL del script'); return; } const ok = await Sync.ya(); if (E.ruta.p === 'ajustes') repintar(); aviso(ok ? 'Este móvil está al día' : Sync.error); },
  nube() { if (Sync.lista()) A.sincronizar(); else if (E.ruta.p !== 'ajustes') { if (esTab(E.ruta.p) && E.ruta.p !== 'biblioteca') sustituir('ajustes'); else ir('ajustes'); } else aviso('Pon abajo la URL y la clave'); },
  async exportar() {
    aviso('Preparando la copia…', 60000); const trozos = [], rs = DB.crudos().filter((r) => !r.d.borrado).map(({ id, col, creado, d, t }) => { const { claveLibros, claveBgg, ...x } = d; return { id, col, creado, d: x, t }; });
    trozos.push(`{"app":"alejandria","v":1,"registros":${JSON.stringify(rs)},"fotos":[`); let n = 0;
    for (const id of DB.fotosUsadas(true)) { const f = await DB.foto(id); if (f) trozos.push(`${n++ ? ',' : ''}${JSON.stringify({ id, datos: await Sync.a64(f.blob) })}`); }
    trozos.push(']}'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(trozos, { type: 'application/json' })); a.download = `alejandria-${M.hoy()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); aviso('Copia guardada en Descargas');
  },
  async recuperar(x) { await DB.recuperar(x); repintar(); aviso('Recuperada'); },
  async copias() {
    E.copias = { carga: Sync.lista() && L.script >= 3 }; ir('copias'); if (!E.copias.carga) return;
    try { await Sync.verCopias(); E.copias = {}; } catch (e) { E.copias = { error: e.message }; }
    if (E.ruta.p === 'copias' && !E.modal) repintar();
  },
  async volverCopia(x) {
    aviso('Descargando la copia…', 60000); const c = M.copia({ nombre: x }), j = JSON.parse((await Sync.llamar({ accion: 'leerCopia', nombre: x })).copia); if (!c || !j || j.app !== 'alejandria' || !Array.isArray(j.registros)) throw new Error('La copia está dañada');
    const n = DB.difieren(j.registros), que = [n.borradas && `${n.borradas === 1 ? 'vuelve 1 ficha borrada' : `vuelven ${M.num(n.borradas)} fichas borradas`}`, n.cambiadas && `${n.cambiadas === 1 ? '1 ficha queda' : `${M.num(n.cambiadas)} fichas quedan`} como ${n.cambiadas === 1 ? 'estaba' : 'estaban'} ese día`].filter(Boolean).join(' y ');
    $('#aviso').classList.remove('ver'); if (!n.salen.length) { aviso('Todo está ya como en esa copia'); return; }
    if (!await confirmar(`¿Volver al ${M.fechaTxt(c.fecha)}?`, `${que ? `${que[0].toUpperCase()}${que.slice(1)}` : 'Cambian los préstamos o los ajustes'}. Lo añadido después se conserva. Se aplica en los dos móviles.`, 'Volver a esta copia')) return;
    await DB.volverA(j.registros); repintar(); aviso('Hecho');
  },
  /* PIN y huella */
  pinNo() { L.pinNo = true; guardaL(); repintar(); aviso('Lo tienes en Ajustes → Seguridad'); },
  async ponerPin() { const p = await pinNuevo('Poner un PIN'); if (!p) return; aviso('Cifrando los datos…', 60000); await Bloqueo.poner(p); await Bloqueo.mirarHuella(); repintar(); aviso('Los datos de este móvil ya están cifrados'); },
  async cambiarPin() { const k = await pinActual('Cambiar PIN', true); if (!k) return; const p = await pinNuevo('Cambiar PIN'); if (!p) return; await Bloqueo.cambiar(k, p); aviso('PIN cambiado'); },
  async quitarPin() { if (!await pinActual('Quitar el PIN', false)) return; aviso('Quitando el cifrado…', 60000); await Bloqueo.quitar(); L.pinNo = true; guardaL(); repintar(); aviso('Este móvil ya no pide PIN'); },
  async huella() {
    if (Bloqueo.conHuella()) { Bloqueo.quitarHuella(); repintar(); aviso('Huella desactivada'); return; }
    const k = await pinActual('Abrir con la huella', true); if (!k) return;
    try { await Bloqueo.ponerHuella(k); aviso('Huella activada'); } catch (e) { aviso(e.name === 'NotAllowedError' ? 'Cancelado' : 'Este móvil no permite usar la huella aquí. Sigue con el PIN'); } repintar();
  },
  async bloquear() { E.fuera = true; await DB.listo(); location.reload(); },
  importar: () => $('#f-copia').click(),
  async borrarTodo() {
    const n = DB.pendientes().length;
    if (!await confirmar('¿Borrar los datos de este móvil?', Sync.lista() ? `La hoja y el otro móvil no se tocan.${n ? ` Hay ${n} cambios sin enviar que se perderán.` : ''}` : 'No está conectado con la hoja: se perderá todo.', 'Borrar')) return;
    E.fuera = true; await DB.borrarTodo(); location.reload();
  },
};
function ponerTira() { $('#pie').querySelectorAll('.tira').forEach((n) => n.remove()); if (E.lomo) { $('#pie').insertAdjacentHTML('afterbegin', V.tira(E.lomo)); vestir($('#pie')); } document.body.classList.toggle('con-tira', !!E.lomo); }

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]');
  if (b && A[b.dataset.a]) { Promise.resolve(A[b.dataset.a](b.dataset.x)).catch((e) => aviso(e.message)).finally(() => { if (E.ruta.p === 'escanear' && !esTexto(document.activeElement)) enfocar(); }); return; }
  if (ev.target.id === 'modal' && E.modal) E.modal.con(''); else if (E.ruta.p === 'escanear' && !esTexto(ev.target)) enfocar();
});
let relojQ;
document.addEventListener('input', (ev) => {
  const t = ev.target, D = t.dataset; alto(t);
  if (t.id === 'lector') { alLector(t); return; }
  if (D.q !== undefined) { E.f.q = t.value; clearTimeout(relojQ); relojQ = setTimeout(() => { E.lomo = ''; ponerTira(); trozo('#res', V.resultados(E.f)); }, 120); return; }
  if (t.id === 'q-elige') { trozo('#elige', V.elegir(t.value)); return; }
  if (D.l) { const v = t.value.trim(); if (D.l === 'url' && v && !DB.urlValida(v)) return; L[D.l] = v; guardaL(); return; }
  if (!E.ed) return; const d = E.ed.d;
  if (D.quien !== undefined) E.ed.quien = t.value; else if (D.prev !== undefined) E.ed.prev = M.fechaVale(t.value) ? t.value : ''; else if (D.c) {
    const km = D.c === 'ancho' ? 'alto' : D.c; if (Object.hasOwn(M.CORR, km)) E.ed.mano.add(km);
    const k = D.c, n = parseFloat(t.value.replace(',', '.'));
    if (['alto', 'ancho', 'grosor'].includes(k)) { d[k] = M.medida(n); if (k === 'alto') d.estA = false; if (k === 'grosor') d.estG = false; } else if (k === 'pags') { d.pags = Math.min(99999, parseInt(t.value, 10) || 0); if (d.estG && d.pags) { d.grosor = M.grosorDe(d.pags); pintarMed(); } } else if (k === 'pub') d.pub = pubDe(t.value); else if (k === 'adq') d.adq = M.fechaVale(t.value) ? t.value : ''; else d[k] = t.value;
    if (k === 'nombre') { if (E.ed.sug && E.ed.sug.no) E.ed.sug = null; sugAuto(); }
    if (k === 'autor') $('[data-c=orden]').placeholder = M.apellido(t.value);
  } else return;
  apuntar();
});
document.addEventListener('change', async (ev) => {
  const t = ev.target, D = t.dataset;
  if (t.id === 'f-camara' || t.id === 'f-galeria') { const f = t.files[0], de = t.id === 'f-camara' ? E.fotoDe : ''; t.value = ''; E.fotoDe = ''; if (de) { if (f) await fotoDirecta(de, f); return; } if (f) ponerFoto(f, t.id === 'f-camara'); return; }
  if (t.id === 'f-copia') { const f = t.files[0]; t.value = ''; if (f) importarCopia(f); return; }
  if (D.orden !== undefined) { L.orden = t.value; L.baja = ['pub', 'adq'].includes(t.value); E.lomo = ''; guardaL(); repintar(); return; }
  if (D.f) { E.f[D.f] = t.value; return; }
  if (D.fin) { const v = pubDe(t.value), r = act(); if (t.value.trim() && !v) { aviso('Pon solo el año, MM/AAAA o DD/MM/AAAA'); return; } if (v > M.hoy()) { aviso('Esa fecha todavía no ha llegado'); return; } if (r) { await DB.cambiar(r.id, 'objeto', { ['f' + D.fin]: v }); pieDe(r.id, D.fin); } return; }
  if (D.met !== undefined) { L.met = t.value; E.todosMet = false; guardaL(); repintar(); return; }
  if (D.color !== undefined && E.ed) { A.edColor(t.value); return; }
  if (D.c === 'pub' && t.value.trim() && !E.ed.d.pub) { aviso('Pon solo el año, MM/AAAA o DD/MM/AAAA'); return; }
  if (D.l === 'url' && t.value.trim() && !DB.urlValida(t.value.trim())) { aviso('La URL tiene que ser de script.google.com y acabar en /exec'); return; }
  if (D.l && Sync.lista()) { Sync.ya(); return; }
  if (D.aj) { const v = t.value.trim(); if (D.aj === 'claveLibros' && v && !/^[\w-]{20,80}$/.test(v)) { aviso('Esa clave de Google Books no parece completa'); return; } if (D.aj === 'claveBgg' && v && !/^[\w.-]{16,200}$/.test(v)) { aviso('Ese permiso no parece completo'); return; } await DB.cambiar(DB.AJ, 'ajustes', { [D.aj]: v }); trozo('#aj-quien', V.quien()); if (D.aj === 'claveLibros') Catalogo.vaciar(); }
});
document.addEventListener('error', (ev) => {
  if (!ev.target.classList || !ev.target.classList.contains('ext')) return;
  const g = ev.target.closest('.caras-op'); (g ? ev.target.closest('button') : ev.target).remove();
  if (g && !g.children.length) trozo('#caras', V.caras({ l: [] }));
}, true);
document.addEventListener('focusout', () => { if (E.tarde) setTimeout(llegaron, 200); });

async function importarCopia(f) {
  try {
    const j = JSON.parse(await f.text()); if (!j || j.app !== 'alejandria' || !Array.isArray(j.registros)) throw new Error('Este archivo no es una copia de Alejandría');
    const n = j.registros.filter((x) => x && x.col === 'objeto').length;
    if (!await confirmar('¿Abrir la copia?', `Trae ${M.plural(n, 'ficha', 'fichas')}. Se juntan con lo que ya hay; si algo está repetido, queda lo más reciente.`, 'Abrir')) return;
    aviso('Abriendo la copia…', 60000); const hay = new Set(await DB.idsFotos());
    for (const x of Array.isArray(j.fotos) ? j.fotos : []) if (x && M.ID.test(x.id) && !hay.has(x.id) && typeof x.datos === 'string') { try { await DB.ponerFoto(Sync.de64(x.datos), x.id); } catch (e) { /* foto dañada */ } }
    await DB.mezclar(j.registros); await DB.reenviarTodo(); Sync.luego(); repintar(); aviso('Copia abierta');
  } catch (e) { aviso(e instanceof SyntaxError ? 'El archivo está dañado' : e.message); }
}

/* ---------- cambios que llegan del otro móvil o de los catálogos ---------- */
function llegaron() {
  if (E.ruta.p === 'escanear') { pintarTanda(); return; }
  const f = document.activeElement;
  if (E.modal || E.ruta.p === 'editor' || esTexto(f) || arr || Carrusel.arrastrando) { E.tarde = E.ruta.p !== 'editor'; return; }
  E.tarde = false; repintar();
}

/* ---------- arranque ---------- */
async function arrancar() {
  tema(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);
  let llave = null; if (Bloqueo.activo()) llave = await Bloqueo.pedir();
  try { await DB.abrir(llave); tema(); } catch (e) { $('#main').innerHTML = '<div class="vacio"><h2>No se han podido abrir los datos</h2><p>Cierra la app y vuelve a abrirla. Si estás en una ventana privada, usa una normal.</p></div>'; if (e.message === 'sin-llave') { $('#main').innerHTML = `<div class="vacio"><h2>Falta la llave de los datos</h2><p>Este móvil ha perdido el PIN guardado y sus datos no se pueden leer. Bórralos y vuelve a conectar con la hoja.</p>${V.btn('borrarTodo', 'trash', 'Borrar los datos de este móvil', 'sec')}</div>`; } return; }
  Bloqueo.mirarHuella().then(() => { if (E.ruta.p === 'ajustes' && !E.modal) repintar(); });
  if (!DB.borrador.leer()) DB.limpiarFotos().catch(() => {});
  DB.alCambiar = Sync.luego; Sync.avisa = nube; Sync.llegaron = llegaron; Catalogo.alPintar = llegaron;
  history.replaceState(E.ruta, '', location.pathname); pintar();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (L.formato < 2) { // versión 2: se vuelven a pedir todos los datos una vez, por si el otro móvil ya la tenía
    if (!DB.biblioteca().length) L.visto = 2;
    const a = DB.uno(DB.AJ); if (a && a.d.tipos && !a.d.tipos.some((t) => t.id === 'revista')) await DB.cambiar(DB.AJ, 'ajustes', { tipos: [...a.d.tipos, M.TIPOS.find((t) => t.id === 'revista')] });
    L.formato = 2; L.seq = 0;
  }
  if (L.formato < 5) { L.formato = 5; L.seq = 0; } // versiones 3, 5 y 7: lo mismo, por los campos y el estado nuevos
  guardaL(); Sync.ya().then(() => { if (E.ruta.p === 'biblioteca' && L.visto < 2) llegaron(); }); Catalogo.vaciar(); Catalogo.reintentar(); if (L.rev.length) Catalogo.repasar();
  addEventListener('online', () => { Sync.ya(); Catalogo.vaciar(); if (L.rev.length) Catalogo.repasar(); });
  setInterval(() => { if (document.visibilityState === 'visible') { Sync.ya(); if (L.cola.length) Catalogo.vaciar(); if (L.rev.length) Catalogo.repasar(); } }, 120000);
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; if (E.ruta.p === 'biblioteca' && !E.modal) repintar(); } });
  let oculta = 0;
  document.addEventListener('visibilitychange', () => {
    if (E.fuera) return;
    if (document.visibilityState === 'hidden') oculta = Date.now(); else if (Bloqueo.activo() && oculta && Date.now() - oculta > 3e5) { E.fuera = true; document.body.classList.add('bloqueada'); DB.listo().then(() => location.reload()); return; }
    if (document.visibilityState === 'visible') { despierta(); Sync.ya(); if (E.ruta.p === 'escanear') enfocar(); } else { guardarBorrador(); if (chorro) { apagarCamara(); if ($('#visor')) { $('#visor').hidden = true; botonCamara(); } } if (DB.pendientes().length) Sync.ya(); }
  });
}
if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller; let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!habia || recargando || E.fuera) return; if (Bloqueo.activo() && !Bloqueo.cerrada) return; /* con PIN no se recarga a media sesión: la versión nueva entra al volver a abrir */ if (E.ed) { E.recargar = true; return; } recargando = true; location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
}
arrancar();
