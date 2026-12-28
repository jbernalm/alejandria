'use strict';
/* Alejandría · carruseles sin fin que se mueven con el dedo.
   Solo existen en la página las portadas que se ven: da igual tener 40 títulos que 4.000 */
const Carrusel = (() => {
  const L = DB.local, GAP = 10, sitio = new Map(); // configuración → posición, para volver donde estaba
  let azar = Math.random() * 1e9, vivos = [], arrastra = null;

  const mod = (a, b) => ((a % b) + b) % b;
  const suerte = (id) => { let h = azar | 0; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return (h ^ h >>> 13) >>> 0; };
  function titulos(c, f) {
    const l = V.filtrar({ ...f, tipo: c.t });
    return c.o === 'azar' ? l.map((r) => [suerte(r.id), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : M.ordenar(l, c.o, c.o === 'pub' || c.o === 'adq');
  }
  function altura(n, nodo) { // lo que queda hasta las pestañas, a partes iguales
    const y = nodo.getBoundingClientRect().top + scrollY, libre = $('#nav').getBoundingClientRect().top - y - 8;
    return Math.round(Math.min(420, Math.max(112, libre / n - (n === 1 ? 132 : 68))));
  }
  function desmontar() { vivos.forEach((c) => c.parar()); vivos = []; arrastra = null; }
  function montar(raiz) {
    desmontar();
    const cs = [...raiz.querySelectorAll('[data-car]')], H = cs.length && altura(cs.length, cs[0].closest('.carruseles'));
    cs.forEach((n) => vivos.push(uno(n, H)));
  }

  function uno(nodo, H) {
    const i = Number(nodo.dataset.car), cfg = L.car[i], clave = `${i}|${cfg.t}|${cfg.o}`, l = titulos(cfg, E.f), rot = nodo.parentNode.querySelector('.car-g'), tipos = DB.ajustes().tipos;
    nodo.style.height = `${H}px`;
    if (!l.length) { nodo.innerHTML = '<p class="nada">Aquí no hay nada con estos filtros.</p>'; if (rot) rot.textContent = ''; return { parar() {} }; }
    const W = nodo.clientWidth, pos = []; let total = 0;
    const anchos = l.map(({ d }) => { const w = Math.round(H * Math.min(1.35, Math.max(0.5, d.alto && d.ancho ? d.ancho / d.alto : 0.66))), a = Math.min(w, W * 0.86); pos.push(total); total += a + GAP; return a; });
    const vuelta = total - GAP >= W, hechos = new Map(), n = l.length;
    const solo = nodo.parentNode.querySelector('.car-pie');
    let x = vuelta ? sitio.get(clave) ?? mod(solo ? (anchos[0] - W) / 2 : -16, total) : (total - GAP - W) / 2, v = 0, cuadro = 0, texto = '', centro = null;
    function indice(p) { let a = 0, b = n - 1; while (a < b) { const m = (a + b + 1) >> 1; if (pos[m] <= p) a = m; else b = m - 1; } return a; }
    function pinta() {
      const ven = new Set(), desde = x - W * 0.5, hasta = x + W * 1.5;
      let ciclo = vuelta ? Math.floor(desde / total) : 0, k = vuelta ? indice(mod(desde, total)) : 0;
      for (;;) {
        const izq = ciclo * total + pos[k]; if (izq > hasta) break;
        const id = ciclo * n + k; ven.add(id); let e = hechos.get(id);
        if (!e) { e = V.caraCarrusel(l[k], H > 220); e.style.width = `${anchos[k]}px`; if (ciclo * n + k < 0 || ciclo) e.tabIndex = -1; nodo.append(e); hechos.set(id, e); e.querySelectorAll('img').forEach(cargar); }
        e.style.transform = `translateX(${(izq - x).toFixed(1)}px)`;
        if (++k === n) { if (!vuelta) break; k = 0; ciclo++; }
      }
      for (const [id, e] of hechos) if (!ven.has(id)) { e.remove(); hechos.delete(id); }
      if (rot) { const r = l[vuelta ? indice(mod(x + W / 2, total)) : 0], t = vuelta && cfg.o !== 'azar' ? M.grupoDe(r.d, cfg.o, tipos)[1] : ''; if (t !== texto) { texto = t; rot.textContent = t; } }
      if (solo) { const r = l[vuelta ? indice(mod(x + W / 2 + GAP / 2, total)) : indice(x + W / 2)]; if (r !== centro) { centro = r; solo.firstChild.textContent = M.titulo(r.d); solo.lastChild.textContent = [r.d.autor, (r.d.pub || '').slice(0, 4)].filter(Boolean).join(' · '); } }
      if (vuelta) sitio.set(clave, mod(x, total));
    }
    let antes = 0;
    function rueda(t) { // inercia: se frena poco a poco
      const dt = Math.min(40, t - antes || 16); antes = t; x += v * dt; v *= Math.exp(-dt / 420); pinta();
      cuadro = Math.abs(v) > 0.02 ? requestAnimationFrame(rueda) : 0;
    }
    const parar = () => { cancelAnimationFrame(cuadro); cuadro = 0; };
    let dedo = null, movido = false;
    nodo.addEventListener('pointerdown', (ev) => { if (dedo || ev.button) return; movido = !!cuadro && Math.abs(v) > 0.15; parar(); v = 0; dedo = { id: ev.pointerId, x0: ev.clientX, x: ev.clientX, t: ev.timeStamp }; });
    nodo.addEventListener('pointermove', (ev) => {
      if (!dedo || ev.pointerId !== dedo.id || !vuelta) return;
      if (arrastra !== nodo) { if (Math.abs(ev.clientX - dedo.x0) < 7) return; arrastra = nodo; movido = true; dedo.x = ev.clientX; dedo.t = ev.timeStamp; try { nodo.setPointerCapture(ev.pointerId); } catch (e) { /* da igual */ } return; }
      const dx = dedo.x - ev.clientX, dt = Math.max(1, ev.timeStamp - dedo.t); x += dx; v = 0.7 * (dx / dt) + 0.3 * v; dedo.x = ev.clientX; dedo.t = ev.timeStamp; if (!cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; pinta(); });
    });
    const suelta = (ev) => { if (!dedo || ev.pointerId !== dedo.id) return; const quieto = ev.timeStamp - dedo.t > 90; dedo = null; if (arrastra !== nodo) return; arrastra = null; parar(); if (quieto || ev.type === 'pointercancel') v = 0; v = Math.max(-4, Math.min(4, v)); antes = 0; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v = 0; pinta(); } else cuadro = requestAnimationFrame((t) => { antes = t; rueda(t); }); if (E.tarde) setTimeout(llegaron, 1500); };
    nodo.addEventListener('pointerup', suelta); nodo.addEventListener('pointercancel', suelta);
    nodo.addEventListener('click', (ev) => { if (movido) { ev.stopPropagation(); ev.preventDefault(); } movido = false; }, true); // arrastrar no es tocar
    nodo.addEventListener('wheel', (ev) => { if (vuelta && Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { ev.preventDefault(); x += ev.deltaX; pinta(); } }, { passive: false });
    nodo.addEventListener('keydown', (ev) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (s && vuelta) { ev.preventDefault(); parar(); x += s * W * 0.5; pinta(); } });
    pinta();
    return { parar };
  }
  return { montar, desmontar, titulos, barajar() { azar = Math.random() * 1e9; for (const k of sitio.keys()) if (k.endsWith('|azar')) sitio.delete(k); }, get arrastrando() { return !!arrastra; } };
})();
