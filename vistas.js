'use strict';
/* Alejandría · pantallas */
const V = (() => {
  const { esc } = M, L = DB.local;
  const btn = (a, i, t, c, x) => `<button class="btn ${c || 'sec'}" data-a="${a}"${x !== undefined ? ` data-x="${esc(x)}"` : ''}>${i ? ico(i) : ''}<span>${t}</span></button>`;
  const chip = (a, x, t, on) => `<button class="chip${on ? ' activo' : ''}" data-a="${a}" data-x="${esc(x)}" aria-pressed="${!!on}">${t}</button>`;
  const campo = (t, k, v, mas, pie) => `<label class="campo"><span>${t}</span><input data-c="${k}" value="${esc(v)}" autocomplete="off" ${mas || ''}>${pie ? `<small>${pie}</small>` : ''}</label>`;
  const sel = (t, attr, v, ops) => `<label class="campo"><span>${t}</span><span class="sel"><select ${attr}>${ops.map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${ico('caret-down')}</span></label>`;
  // Barra de estados: el marcador se desliza y agranda el icono del estado elegido, con su nombre
  const desliza = (n, v, est, icos, nombre) => {
    const ops = est.map((t, i) => [i, t]).filter((x) => x[1]), i = v === 4 ? -1 : Math.max(0, ops.findIndex((x) => x[0] === v)); // -1: ninguno marcado
    return `<div class="desliza d${ops.length}" role="slider" tabindex="0" data-n="${n}" aria-label="${nombre}" aria-valuemin="-1" aria-valuemax="${ops.length - 1}" aria-valuenow="${i}" ><i class="marca"></i><em class="nada-m" aria-hidden="true">Sin marcar</em>${ops.map(([k, t], j) => `<span class="pa${j === i ? ' on' : ''}" data-e="${k}" data-t="${t}">${ico(icos[k])}<b>${t}</b></span>`).join('')}</div>`;
  };
  // Debajo de la barra: fecha (solo si se quiere poner) y estrellas
  function pieEstado(d, n, abre) {
    const e = d['l' + n] || 0, nota = d['n' + n] || 0, f = d['f' + n] || ''; if (e !== 2 && e !== 3) return '';
    const fecha = e !== 2 ? '' : f || abre ? `<label><span class="oculto">Fecha en que ${esc(persona(n))} lo terminó</span><input data-fin="${n}" value="${esc(M.fechaTxt(f))}" placeholder="Año o DD/MM/AAAA" maxlength="10" autocomplete="off"></label>` : btn('ponerFin', 'calendar-blank', 'Fecha', 'txt', n);
    return `<div class="fin">${fecha}<div class="estrellas" role="group" aria-label="Nota de ${esc(persona(n))}">${[1, 2, 3, 4, 5].map((k) => `<button data-a="nota" data-x="${n}|${k}" class="${k <= nota ? 'si' : ''}" aria-label="${M.plural(k, 'estrella', 'estrellas')}" aria-pressed="${k === nota}">${ico('star')}</button>`).join('')}</div></div>`;
  }
  const segm = (a, v, ops, nombre) => `<div class="segm" role="group" aria-label="${nombre}">${ops.map(([k, t]) => `<button data-a="${a}" data-x="${esc(k)}" aria-pressed="${k === v}">${t}</button>`).join('')}</div>`;
  const inter = (a, on, t, s, x) => `<button class="fila-int" role="switch" aria-checked="${!!on}" data-a="${a}"${x ? ` data-x="${x}"` : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><i class="int"></i></button>`;
  const vacio = (i, h, p, b) => `<div class="vacio">${ico(i)}<h2>${h}</h2><p>${p}</p>${b || ''}</div>`;
  const persona = (n) => DB.ajustes()['p' + n] || (n === L.quien ? 'Yo' : `Persona ${n}`);
  const inicial = (n) => (DB.ajustes()['p' + n] || String(n)).trim()[0].toUpperCase();
  const colorV = (d) => d.color || '#aeb896';
  const est = (d, n) => DB.verbo(d).est[d['l' + n] || 0];

  /* ---------- biblioteca ---------- */
  const FILTROS0 = () => ({ q: '', tipo: '', fmt: '', plat: '', pre: '', leido: '', quien: '', genero: '', editorial: '', donde: '', color: '', falta: false, duda: false, grupo: null });
  function filtrar(f, l) {
    const q = M.plano(f.q.trim()), pal = q.split(/\s+/).filter(Boolean), cod = M.codigo(f.q);
    return (l || DB.biblioteca()).filter((r) => {
      const d = r.d, p = DB.prestamo(r.id);
      if (f.tipo && d.tipo !== f.tipo) return false;
      if (f.fmt && (d.fmt === 'd' ? 'd' : 'f') !== f.fmt) return false;
      if (f.plat && (!DB.esVideo(d) || (DB.plat(d) || { id: '-' }).id !== f.plat)) return false;
      if (f.pre === 'casa' && p && !p.d.entra) return false;
      if (f.pre === 'fuera' && !(p && !p.d.entra)) return false;
      if (f.pre === 'ajeno' && !(p && p.d.entra)) return false;
      if (f.leido === 'si' && !M.hecho(d, f.quien)) return false;
      if (f.leido === 'no' && (M.hecho(d, f.quien) || M.dejado(d, f.quien) || M.sinMarcar(d, f.quien))) return false;
      if (f.leido === 'nada' && !(f.quien ? M.sinMarcar(d, f.quien) : d.l1 === 4 || d.l2 === 4)) return false;
      if (f.leido === 'dejado' && !(f.quien ? M.dejado(d, f.quien) : d.l1 === 3 || d.l2 === 3)) return false;
      if (f.leido === 'medio' && !(f.quien === '1' ? d.l1 === 1 : f.quien === '2' ? d.l2 === 1 : f.quien === 'y' ? d.l1 === 1 && d.l2 === 1 : d.l1 === 1 || d.l2 === 1)) return false;
      if (['genero', 'editorial', 'donde'].some((k) => f[k] && M.plano(d[k]) !== f[k])) return false;
      if (f.color !== '' && String(M.familia(d.color)) !== f.color) return false;
      if (f.falta && !falta(r)) return false;
      if (f.duda && !d.duda) return false;
      if (f.grupo && M.grupoDe(d, f.grupo.campo, DB.ajustes().tipos)[0] !== f.grupo.k) return false;
      if (cod && d.codigo === cod) return true;
      if (!pal.length) return true;
      const t = M.plano([d.nombre, d.autor, d.editorial, d.genero, d.donde, d.codigo, d.num, d.plat && (DB.plat(d) || {}).n, p && p.d.quien].join(' '));
      return pal.every((x) => t.includes(x));
    });
  }
  const falta = (r) => !r.d.nombre || L.cola.includes(r.id);
  const nFiltros = (f) => ['fmt', 'plat', 'pre', 'leido', 'genero', 'editorial', 'donde', 'color', 'grupo'].filter((k) => f[k]).length + (f.falta ? 1 : 0) + (f.duda ? 1 : 0);

  function biblioteca(f) {
    const todo = DB.biblioteca(), tipos = DB.ajustes().tipos.filter((t) => todo.some((r) => r.d.tipo === t.id)), b = DB.borrador.leer();
    const pide = b ? `<div class="tarjeta"><h2>Tenías una ficha a medias</h2><p class="nota-pie">${esc(M.titulo(b.d))}</p><div class="fila-btn">${btn('seguirBorrador', 'pencil-simple', 'Seguir', 'pri')}${btn('tirarBorrador', '', 'Descartar', 'txt')}</div></div>` : '';
    const cand = !Bloqueo.activo() && !L.pinNo && todo.length ? `<div class="tarjeta"><div class="tit"><span class="cuadro">${ico('lock-key')}</span><h2>Protege la biblioteca con un PIN</h2></div><p class="nota-pie">Cifra lo que se guarda en este móvil. Se pide al abrir la app y tras 5 minutos fuera de ella.</p><div class="fila-btn">${btn('ponerPin', 'lock-key', 'Poner un PIN', 'pri')}${btn('pinNo', '', 'Ahora no', 'txt')}</div></div>` : '';
    const libros = todo.filter((r) => M.esLibro(r.d.codigo)).length, rep = L.rev.length ? `<p class="aviso-fila">${ico('magnifying-glass')}<span>${Catalogo.estadoRev && !Catalogo.revisando ? `Repaso en pausa: ${esc(Catalogo.estadoRev)}` : `Repasando los libros: quedan ${L.rev.length}`}</span></p>` : L.visto < 2 && libros && Sync.lista() && L.script >= 2 ? `<div class="tarjeta"><h2>¿Repaso los ${libros} libros guardados?</h2><p class="nota-pie">Con la Biblioteca Nacional: corrijo los géneros que puso mal la app, completo lo que falte y señalo las ediciones dudosas. No toco lo que hayáis escrito. Basta con hacerlo en un móvil.</p><div class="fila-btn">${btn('repasar', 'check', 'Repasar', 'pri')}${btn('noRepasar', '', 'Ahora no', 'txt')}</div></div>` : '';
    if (!todo.length) return pide + vacio('books', 'La biblioteca está vacía', 'Conecta el lector, escanea un código y aparecerá aquí con sus datos.', btn('irEscanear', 'barcode', 'Empezar a escanear', 'pri') + (Sync.lista() ? '' : btn('ir', 'cloud-check', 'Ya la tengo en una hoja', 'sec', 'ajustes')));
    const n = nFiltros(f);
    return `${pide}${cand}${rep}<div class="busca-fila"><div class="buscador">${ico('magnifying-glass')}<input type="search" data-q placeholder="Título, autor, código…" value="${esc(f.q)}" autocomplete="off" aria-label="Buscar"></div><button class="b-ico borde${n ? ' lleno' : ''}" data-a="filtros" aria-label="Filtros${n ? `: ${n} puestos` : ''}">${ico('sliders-horizontal')}${n ? `<i class="num">${n}</i>` : ''}</button></div>
      ${L.vista === 'carrusel' ? '' : `<div class="chips">${chip('tipo', '', 'Todo', !f.tipo)}${tipos.map((t) => chip('tipo', t.id, esc(t.n), f.tipo === t.id)).join('')}</div>`}
      <div class="linea-orden${L.vista === 'carrusel' ? ' suelta' : ''}">${L.vista === 'carrusel' ? segm('nCar', String(L.nCar), [['1', '1'], ['2', '2'], ['3', '3']], 'Número de carruseles') : `<label class="orden"><span class="oculto">Ordenar por</span><select data-orden>${M.ORDENES.map(([k, t]) => `<option value="${k}"${k === L.orden ? ' selected' : ''}>${t}</option>`).join('')}</select>${ico('caret-down')}</label>
        <button class="b-ico" data-a="sentido" aria-label="${L.baja ? 'De mayor a menor. Cambiar' : 'De menor a mayor. Cambiar'}">${ico(L.baja ? 'sort-descending' : 'sort-ascending')}</button>`}<span class="hueco"></span>
        ${segm('vista', L.vista, [['lomos', `${ico('books')}<span class="oculto">Lomos</span>`], ['portadas', `${ico('image')}<span class="oculto">Portadas</span>`], ['lista', `${ico('list-bullets')}<span class="oculto">Lista</span>`], ['carrusel', `${ico('slideshow')}<span class="oculto">Carrusel</span>`]], 'Vista')}</div>
      <div id="res">${resultados(f)}</div>`;
  }
  const NQUIEN = () => [['', 'Cualquiera'], ['1', esc(persona(1))], ['2', esc(persona(2))], ['y', 'Los dos']];
  function puestos(f) {
    const o = [], q = f.leido && f.quien ? ` · ${NQUIEN().find((x) => x[0] === f.quien)[1]}` : '';
    if (f.grupo) o.push(['grupo', esc(f.grupo.n)]);
    if (f.fmt) o.push(['fmt', f.fmt === 'd' ? 'En digital' : 'En físico']);
    if (f.plat) o.push(['plat', esc((DB.ajustes().plats.find((p) => p.id === f.plat) || { n: 'Sin plataforma' }).n)]);
    if (f.pre) o.push(['pre', { casa: 'En casa', fuera: 'Prestados', ajeno: 'Nos los han prestado' }[f.pre]]);
    if (f.leido) o.push(['leido', { si: 'Leídos o jugados', medio: 'A medias', no: 'Pendientes', dejado: 'Abandonados', nada: 'Sin marcar' }[f.leido] + q]);
    for (const k of ['genero', 'editorial', 'donde']) if (f[k]) o.push([k, esc((DB.todos('objeto').find((r) => M.plano(r.d[k]) === f[k]) || { d: { [k]: f[k] } }).d[k])]);
    if (f.color) o.push(['color', M.FAMILIAS[Number(f.color)][0]]);
    if (f.falta) o.push(['falta', 'Por completar']);
    if (f.duda) o.push(['duda', 'Edición por elegir']);
    return o.length ? `<div class="quitables">${o.map(([k, t]) => `<button data-a="quitarFiltro" data-x="${k}">${t}${ico('x')}<span class="oculto">Quitar filtro</span></button>`).join('')}</div>` : '';
  }
  function cifras(m, quien) {
    return `<b>${M.plural(m.n, 'título', 'títulos')}</b>${m.n > m.dig ? ` · ${M.cmTxt(m)} · ${M.rango(m).replace(' cm', '')} cm de alto` : ' · en digital'} · ${m.hechos} hechos, ${m.pend} pend.`;
  }
  const NORD = (o) => (o === 'azar' ? 'Al azar' : M.ORDENES.find((x) => x[0] === o)[1]);
  const tipoCar = (t) => (t && DB.ajustes().tipos.find((x) => x.id === t) || { n: 'Todo' }).n;
  function carruseles(f) {
    return `${puestos(f)}<div class="carruseles">${L.car.slice(0, L.nCar).map((c, i) => `<section class="car"><div class="car-t"><button data-a="cfgCar" data-x="${i}" aria-label="Cambiar el carrusel ${i + 1}: ${esc(tipoCar(c.t))}, ${NORD(c.o)}"><b>${esc(tipoCar(c.t))}</b><small>${NORD(c.o)}</small>${ico('caret-down')}</button>${c.o === 'azar' ? `<button class="b-ico" data-a="barajar" aria-label="Barajar">${ico('shuffle')}</button>` : '<span class="car-g"></span>'}</div><div class="tira-car" data-car="${i}" role="group" aria-label="Carrusel ${i + 1}"></div>${L.nCar === 1 ? '<div class="car-pie"><b></b><small></small></div>' : ''}</section>`).join('')}</div>`;
  }
  function caraCarrusel(r, grande) {
    const b = document.createElement('button'); b.className = 'cc'; b.dataset.a = 'ficha'; b.dataset.x = r.id; b.setAttribute('aria-label', M.titulo(r.d)); b.style.backgroundColor = colorV(r.d);
    b.innerHTML = `${portada(r.d, !grande)}<span class="sellos">${sellos(r)}</span>`; const s = b.querySelector('.falsa'); if (s) s.style.backgroundColor = colorV(r.d); return b;
  }
  const cfgCar = (i) => { const c = L.car[i], usados = new Set(DB.biblioteca().map((r) => r.d.tipo)); return `<div class="campo"><span>Qué muestra</span><div class="chips envuelve">${[{ id: '', n: 'Todo' }, ...DB.ajustes().tipos.filter((t) => usados.has(t.id))].map((t) => chip('carT', `${i}|${t.id}`, esc(t.n), c.t === t.id)).join('')}</div></div><div class="campo"><span>Ordenado por</span><div class="chips envuelve">${[...M.ORDENES.map((o) => o[0]), 'azar'].map((o) => chip('carO', `${i}|${o}`, NORD(o), c.o === o)).join('')}</div></div>`; };
  function resultados(f) {
    if (L.vista === 'carrusel') return carruseles(f);
    const l = M.ordenar(filtrar(f), L.orden, L.baja), sin = l.length === 0, porComp = DB.biblioteca().filter(falta).length;
    const at = DB.atrasados().length, atr = at ? `<button class="aviso-fila" data-a="verAtrasados">${ico('handshake')}<span>${M.plural(at, 'préstamo atrasado', 'préstamos atrasados')}</span>${ico('caret-right')}</button>` : '';
    const nd = DB.biblioteca().filter((r) => r.d.duda).length, av = atr + (nd && !f.duda ? `<button class="aviso-fila" data-a="porElegir">${ico('books')}<span>${M.plural(nd, 'edición por elegir', 'ediciones por elegir')}</span>${ico('caret-right')}</button>` : '') + (porComp && !f.falta ? `<button class="aviso-fila" data-a="porCompletar">${ico('warning')}<span>${M.plural(porComp, 'ficha por completar', 'fichas por completar')}</span>${ico('caret-right')}</button>` : '');
    const p = puestos(f);
    if (sin) return av + p + `<p class="nada">Nada coincide con la búsqueda.${f.q || p || f.tipo ? ` <button class="enlace" data-a="quitarFiltros">Quitar filtros</button>` : ''}</p>`;
    const juntos = L.juntos[L.orden], pinta = { lomos: baldas, portadas, lista }[L.vista];
    const g = juntos ? M.agrupar(l, L.orden, DB.ajustes().tipos) : [{ k: null, l }];
    return `${av}${p}<div class="cuenta"><small>${M.plural(l.length, 'título', 'títulos')}</small><button class="enlace" data-a="juntos" aria-pressed="${juntos}">${juntos ? 'Todo seguido' : 'Separar por grupos'}</button>${L.vista === 'lomos' ? `<button class="b-ico" data-a="escala" aria-label="Cambiar el tamaño de los lomos">${ico('magnifying-glass-plus')}</button>` : ''}</div>`
      + `<div class="grupos">${g.map((x) => `<section class="grupo${L.vista === 'lomos' && juntos && corto(x.l) ? ' corto' : ''}">${x.k === null ? '' : `<button class="grupo-t" data-a="grupo" data-x="${esc(x.k)}">${L.orden === 'color' && x.k ? `<i class="muestra" data-fondo="${M.FAMILIAS[Number(x.k)][1]}"></i>` : ''}<h2>${esc(x.n)}</h2><small>${resumen(M.metricas(x.l, ''))}</small>${ico('caret-right')}</button>`}${pinta(x.l)}</section>`).join('')}</div>`;
  }
  const resumen = (m) => `${m.n}${m.n > m.dig ? ` · ${M.cmTxt(m)}` : ''}`;

  /* lomos a escala: cada balda se llena hasta el ancho de la pantalla */
  const ESC = [0, 5.2, 7.4, 10.5];
  const anchoUtil = () => Math.min(640, document.documentElement.clientWidth) - 32;
  function medidasLomo(d) {
    const k = ESC[L.escala], dig = d.fmt === 'd';
    const alto = dig ? 18 : d.alto || 21, grosor = dig ? 1.3 : d.grosor || 2;
    return { h: Math.round(Math.min(40, Math.max(9, alto)) * k), w: Math.max(L.escala === 1 ? 10 : 13, Math.round(Math.min(20, grosor) * k)) };
  }
  function lomo(r, m) {
    const d = r.d, c = colorV(d), p = DB.prestamo(r.id), n = [...r.id].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7), claro = M.sobre(c) === '#15171a';
    const cl = ['lomo', `o${n % 6}`, claro ? 'claro' : 'osc', d.fmt === 'd' ? 'dig' : '', p && !p.d.entra ? 'fuera' : '', p && p.d.entra ? 'ajeno' : '', d.lomo ? 'conf' : '', E.lomo === r.id ? 'sube' : ''].filter(Boolean).join(' ');
    const dos = m.w >= 22 && d.autor && m.h > 110;
    return `<button class="${cl}" data-a="lomo" data-x="${r.id}" data-fondo="${c}" data-w="${m.w}" data-h="${m.h}" aria-label="${esc(M.titulo(d))}${d.autor ? `, ${esc(d.autor)}` : ''}${p && !p.d.entra ? ' (prestado)' : ''}">${d.lomo ? `<img data-foto="${d.lomo}" alt="">` : m.w >= 10 ? `<span class="lt${m.w < 17 ? ' fino' : m.w > 34 ? ' ancho' : ''}"><b>${esc(M.titulo(d))}</b>${dos ? `<em>${esc(M.apellido(d.autor))}</em>` : ''}</span>` : ''}${d.fmt === 'd' ? ico('device-tablet', 'marca') : ''}</button>`;
  }
  function baldas(l) {
    const W = anchoUtil() - 12, filas = []; let f = [], w = 0;
    for (const r of l) { const m = medidasLomo(r.d); if (w + m.w + 1 > W && f.length) { filas.push(f); f = []; w = 0; } f.push([r, m]); w += m.w + 1; }
    if (f.length) filas.push(f);
    return filas.map((x) => `<div class="balda"><div class="libros">${x.map(([r, m]) => lomo(r, m)).join('')}</div></div>`).join('');
  }
  // Los grupos pequeños van de dos en dos en la misma balda
  const corto = (l) => l.reduce((a, r) => a + medidasLomo(r.d).w + 1, 12) <= (anchoUtil() - 16) / 2;
  const portada = (d, mini) => (d.foto ? `<img data-foto="${d.foto}"${mini ? ' data-mini="1"' : ''} alt="">` : `<span class="falsa ${M.sobre(colorV(d)) === '#15171a' ? 'claro' : 'osc'}" data-fondo="${colorV(d)}"><b>${esc(M.titulo(d))}</b><small>${esc(M.primero(d.autor))}</small></span>`);
  function sellos(r) {
    const p = DB.prestamo(r.id), o = [];
    if (p) o.push(`<i class="sello pre" title="${p.d.entra ? 'Nos lo han prestado' : 'Prestado'}">${ico(p.d.entra ? 'hand-arrow-down' : 'hand-arrow-up')}</i>`);
    if (r.d.fmt === 'd') o.push(`<i class="sello">${ico('device-tablet')}</i>`);
    return o.join('');
  }
  const quienes = (d) => [1, 2].filter((n) => d['l' + n] && d['l' + n] !== 4).map((n) => `<i class="ini${d['l' + n] === 2 ? ' ya' : ''}" title="${esc(persona(n))}: ${est(d, n)}">${esc(inicial(n))}</i>`).join('');
  function portadas(l) {
    const n = innerWidth >= 560 ? 4 : 3, o = [];
    for (let i = 0; i < l.length; i += n) o.push(`<div class="balda caras n${n}">${l.slice(i, i + n).map((r) => `<button class="cara" data-a="ficha" data-x="${r.id}" aria-label="${esc(M.titulo(r.d))}"><span class="cara-i">${portada(r.d, true)}<span class="sellos">${sellos(r)}</span></span></button>`).join('')}</div>`);
    return o.join('');
  }
  /* Pistas para reconocer lo que no tiene título: cuándo se añadió, si el código se repite y qué se leyó antes y después */
  const RATO = 20 * 60000; // más allá ya no es la misma tanda
  let vecinosDe = null;
  function vecinos(r) {
    if (!vecinosDe) { vecinosDe = DB.biblioteca().filter((x) => x.creado && x.d.nombre).sort((a, b) => a.creado - b.creado); setTimeout(() => { vecinosDe = null; }, 0); } // vale para un solo pintado
    let a = null, b = null; for (const x of vecinosDe) { if (x.id === r.id) continue; if (x.creado <= r.creado) a = x; else { b = x; break; } }
    return [a && r.creado - a.creado < RATO ? a : null, b && b.creado - r.creado < RATO ? b : null].map((x) => x && `«${esc(M.titulo(x.d))}»`);
  }
  function pistas(r) {
    const f = r.creado ? new Date(r.creado) : null, d2 = (n) => String(n).padStart(2, '0'), igual = r.d.codigo ? DB.biblioteca().filter((x) => x.d.codigo === r.d.codigo).length : 1, [a, b] = r.creado ? vecinos(r) : [];
    const cuando = f ? `${d2(f.getDate())}/${d2(f.getMonth() + 1)}/${f.getFullYear()}, ${f.getHours()}:${d2(f.getMinutes())}` : '';
    return { cuando, cab: [esc(DB.tipo(r.d.tipo).n), cuando, r.d.donde && esc(r.d.donde)].filter(Boolean).join(' · '), rep: igual > 1 ? `${igual} fichas con este código` : '', junto: a && b ? `Entre ${a} y ${b}` : a ? `Después de ${a}` : b ? `Antes de ${b}` : '' };
  }
  const pistasTxt = (r) => { const p = pistas(r); return `${[p.cab, p.rep && '<em>código repetido</em>'].filter(Boolean).join(' · ')}${p.junto ? `</small><small>${p.junto}` : ''}`; };
  const enInternet = (d) => (d.codigo ? `<a class="btn sec" href="https://www.google.com/search?q=${encodeURIComponent(d.codigo)}" target="_blank" rel="noopener noreferrer">${ico('globe')}<span>Buscar en internet</span></a>` : '');
  function tarjetaPistas(r) {
    if (r.d.nombre) return ''; const p = pistas(r), jug = DB.tipo(r.d.tipo).v === 'jugar';
    return `<div class="tarjeta pistas"><div class="tit"><h2>Pistas para reconocerlo</h2></div>${p.cuando ? `<p>Añadido: ${p.cuando}</p>` : ''}${p.junto ? `<p>${p.junto}, por orden de escaneo.</p>` : ''}${p.rep ? `<p>${p.rep}: puede ser el mismo leído dos veces${r.d.tipo === 'revista' ? ' u otro número' : ''}.</p>` : ''}<div class="fila-btn">${btn('fotoPista', 'camera', r.d.foto ? 'Otra foto' : 'Hacer foto', 'sec', r.id)}${enInternet(r.d)}</div><div class="fila-btn">${btn(jug ? 'elegirEd' : 'ponerTitulo', jug ? 'magnifying-glass' : 'pencil-simple', jug ? 'Buscar por el nombre' : r.d.tipo === 'revista' ? 'Poner título y número' : 'Poner el título', 'pri', r.id)}</div></div>`;
  }
  const platTxt = (d) => { const p = DB.plat(d); return p ? `${p.n} · ${d.fmt === 'd' ? 'Digital' : 'Físico'}` : ''; };
  const fila = (r, mas) => { const d = { nombre: '', autor: '', pub: '', ...r.d }; return `<li><button class="fila" data-a="ficha" data-x="${r.id}"><span class="mini">${portada(d, true)}</span><span class="fila-t"><b>${esc(M.titulo(d))}</b><small>${mas || (!d.nombre ? pistasTxt(r) : '') || esc([platTxt(d), d.autor, d.pub.slice(0, 4)].filter(Boolean).join(' · ')) || '&nbsp;'}</small></span><span class="fila-s">${sellos(r)}${quienes(d)}</span></button></li>`; };
  const lista = (l) => `<ul class="filas">${l.map((r) => fila(r)).join('')}</ul>`;
  function tira(id) { // al tocar un lomo sale del estante y se ve aquí
    const r = id && DB.uno(id); if (!r) return '';
    return `<div class="tira"><button class="fila" data-a="ficha" data-x="${r.id}"><span class="mini">${portada(r.d, true)}</span><span class="fila-t"><b>${esc(M.titulo(r.d))}</b><small>${esc([(DB.plat(r.d) || {}).n, r.d.autor, medTxt(r.d)].filter(Boolean).join(' · '))}</small></span>${ico('caret-right')}</button><button class="b-ico" data-a="bajarLomo" aria-label="Cerrar">${ico('x')}</button></div>`;
  }
  const medTxt = (d) => (d.fmt === 'd' ? 'En digital' : d.alto ? `${d.estA || d.estG ? '≈ ' : ''}${M.num(d.alto)}${d.ancho ? ` × ${M.num(d.ancho)}` : ''} × ${M.num(d.grosor)} cm` : 'Sin medir');

  const listaFiltros = (f) => {
    const l = DB.biblioteca(), gs = M.agrupar(M.ordenar(l.filter((r) => r.d.genero), 'genero'), 'genero', []), cs = [...new Set(l.map((r) => M.familia(r.d.color)))].sort((a, b) => a - b), op = (k, ops) => `<div class="chips envuelve">${ops.map(([v, t]) => chip('filtro', `${k}|${v}`, t, f[k] === v)).join('')}</div>`;
    return `<div class="campo"><span>Leído o jugado</span>${op('leido', [['si', 'Sí'], ['medio', 'A medias'], ['no', 'Pendiente'], ['dejado', 'Abandonado'], ['nada', 'Sin marcar']])}</div><div class="campo"><span>¿Quién?</span>${op('quien', NQUIEN())}</div>
      <div class="campo"><span>Préstamos</span>${op('pre', [['casa', 'En casa'], ['fuera', 'Prestados'], ['ajeno', 'Nos los han prestado']])}</div>
      <div class="campo"><span>Formato</span>${op('fmt', [['f', 'Físico'], ['d', 'Digital']])}</div>
      ${l.some((r) => DB.esVideo(r.d)) ? `<div class="campo"><span>Plataforma</span>${op('plat', [...DB.ajustes().plats.filter((p) => f.plat === p.id || l.some((r) => DB.plat(r.d) === p)).map((p) => [p.id, esc(p.n)]), ...(f.plat === '-' || l.some((r) => DB.esVideo(r.d) && !DB.plat(r.d)) ? [['-', 'Sin plataforma']] : [])])}</div>` : ''}
      ${gs.length ? `<div class="campo"><span>Género</span>${op('genero', gs.map((g) => [g.k, esc(g.n)]))}</div>` : ''}
      ${[['editorial', 'Editorial', 'Todas'], ['donde', 'Dónde está', 'Todos los sitios']].map(([k, t, n]) => { const o = M.agrupar(l.filter((r) => r.d[k]), k, []).sort((a, b) => M.cmp(a.n, b.n)); return o.length ? sel(t, `data-f="${k}"`, f[k], [['', n], ...o.map((g) => [g.k, `${g.n} (${g.l.length})`])]) : ''; }).join('')}
      <div class="campo"><span>Color</span><div class="chips envuelve">${cs.map((c) => chip('filtro', `color|${c}`, `${c < 12 ? `<i class="muestra" data-fondo="${M.FAMILIAS[c][1]}"></i>` : ''}${M.FAMILIAS[c][0]}`, f.color === String(c))).join('')}</div></div>`;
  };

  /* ---------- ficha ---------- */
  function ficha(r) {
    const d = { nombre: '', autor: '', pub: '', adq: '', genero: '', ...r.d }, t = DB.tipo(d.tipo), v = M.VERBOS[t.v], p = DB.prestamo(r.id);
    const igual = d.codigo ? DB.biblioteca().filter((x) => x.d.codigo === d.codigo).length : 1;
    const hist = DB.todos('prestamo').filter((x) => x.d.de === r.id && x.d.hasta).sort((a, b) => (a.d.hasta < b.d.hasta ? 1 : -1));
    const dato = (k, x) => (x ? `<div><dt>${k}</dt><dd>${x}</dd></div>` : '');
    const st = (n) => `<div class="campo"><span>${esc(persona(n))}</span>${desliza(n, d['l' + n] || 0, v.est, v.icos, `Estado de ${esc(persona(n))}`)}<div data-pie="${n}">${pieEstado(d, n)}</div></div>`;
    const corr = M.corregidos(r).map((k) => M.CORR[k]);
    return `<div class="fi-cab"><button class="fi-foto" ${d.foto ? `data-a="verFoto" data-x="${d.foto}"` : 'data-a="editar"'} aria-label="${d.foto ? 'Ver la portada' : 'Poner una portada'}">${portada(d)}</button><div class="cabeza"><h1>${esc(M.titulo(d))}</h1>${d.autor ? `<p class="fi-autor">${esc(d.autor)}</p>` : ''}<div class="pills"><span class="pill">${esc(t.n)}</span>${d.genero ? `<span class="pill">${esc(d.genero)}</span>` : ''}${platTxt(d) ? `<span class="pill">${d.fmt === 'd' ? ico('device-tablet') : ''}${esc(platTxt(d))}</span>` : d.fmt === 'd' ? `<span class="pill">${ico('device-tablet')}Digital</span>` : ''}${igual > 1 ? `<span class="pill">${igual} ejemplares</span>` : ''}</div></div></div>
      ${avisoBusca(r)}${tarjetaPistas(r)}
      ${DB.esVideo(d) && !DB.plat(d) ? `<div class="tarjeta"><div class="tit"><h2>¿De qué plataforma es?</h2></div><div class="chips envuelve">${DB.ajustes().plats.filter((y) => y.f || !(p || d.ajeno)).map((y) => chip('ponPlat', y.id, esc(y.n), false)).join('')}</div></div>` : ''}
      <div class="tarjeta">${st(1)}${st(2)}</div>
      ${p ? `<div class="tarjeta prestado"><div class="tit"><span class="cuadro">${ico(p.d.entra ? 'hand-arrow-down' : 'hand-arrow-up')}</span><h2>${p.d.entra ? 'Nos lo ha prestado' : 'Lo tiene'} ${esc(p.d.quien)}</h2></div><p class="nota-pie">${p.d.desde ? M.hace(p.d.desde)[0].toUpperCase() + M.hace(p.d.desde).slice(1) : 'Sin fecha'}${vuelta(p)}</p><div class="fila-btn">${btn('ponerPrev', 'calendar-blank', p.d.prev ? 'Cambiar fecha' : 'Fecha de vuelta', 'sec', p.id)}${btn('devuelto', 'check', 'Devuelto', 'sec', p.id)}</div></div>` : `<div class="fila-btn suelta">${d.fmt === 'd' || d.ajeno ? '' : btn('prestar', 'hand-arrow-up', 'Prestar', 'sec', r.id)}${elegible(d) ? btn('elegirEd', v === M.VERBOS.jugar ? 'magnifying-glass' : 'books', v === M.VERBOS.jugar ? 'Buscar juego' : 'Cambiar edición', 'sec', r.id) : ''}</div>`}
      <dl class="tarjeta">${dato(d.fmt === 'd' ? 'Está en' : 'Dónde está', esc(d.donde))}${dato('Editorial', esc(d.editorial))}${dato('Edición', esc(d.edic))}${dato('Publicación', M.fechaTxt(d.pub))}${dato(d.ajeno ? 'Llegó' : 'Adquisición', M.fechaTxt(d.adq))}${dato('Páginas', d.pags ? M.num(d.pags) : '')}${dato('Medidas', d.fmt === 'd' ? '' : medTxt(d))}${dato('Color', d.color ? `<i class="muestra" data-fondo="${d.color}"></i> ${M.FAMILIAS[M.familia(d.color)][0]}` : '')}${dato('Código', esc(d.codigo))}</dl>
      ${d.src || corr.length ? `<p class="nota-pie aire">${d.src ? `Datos de ${esc(d.src)}${d.srcF ? `, ${M.fechaTxt(d.srcF)}` : ''}. ` : ''}${corr.length ? `Corregido por vosotros: ${corr.join(', ')}.` : ''}</p>` : ''}
      ${d.fmt !== 'd' && (d.estA || d.estG) ? `<p class="nota-pie aire">El signo ≈ indica que ${d.estA && d.estG ? 'el alto y el grosor son una estimación' : d.estA ? 'el alto es una estimación' : 'el grosor es una estimación'}. <button class="enlace" data-a="medir">Poner las medidas</button></p>` : ''}
      ${d.notas ? `<div class="tarjeta"><div class="tit"><h2>Notas</h2></div><p class="largo">${esc(d.notas)}</p></div>` : ''}
      ${hist.length ? `<div class="tarjeta"><div class="tit"><h2>Préstamos anteriores</h2></div>${hist.map((x) => `<p class="hist">${esc(x.d.quien)} <small>${[x.d.desde, x.d.hasta].map(M.fechaTxt).filter(Boolean).join(' – ')}</small></p>`).join('')}</div>` : ''}`;
  }
  // «vuelve el 12/01/2027» o «tenía que volver hace 3 días»
  const vuelta = (p) => (!p.d.prev || p.d.hasta ? '' : p.d.prev < M.hoy() ? ` · <strong class="tarde">${p.d.entra ? 'había que devolverlo' : 'tenía que volver'} ${M.hace(p.d.prev)}</strong>` : ` · ${p.d.entra ? 'hay que devolverlo' : 'vuelve'} el ${M.fechaTxt(p.d.prev)}`);
  function avisoBusca(r) {
    if (Catalogo.buscando(r.id)) return `<p class="aviso-fila">${ico('magnifying-glass')}<span>Buscando los datos…</span></p>`;
    const m = Catalogo.estado.get(r.id);
    if (r.d.duda) return `<div class="aviso-fila">${ico('warning')}<span>${duda(r.d)}</span>${btn('elegirEd', '', 'Elegir', 'txt', r.id)}</div>`;
    if (m || !r.d.nombre) return `<div class="aviso-fila">${ico('warning')}<span>${esc(m || 'Faltan los datos')}</span>${r.d.codigo ? btn('rebuscar', '', 'Buscar', 'txt', r.id) : ''}</div>`;
    return '';
  }

  const elegible = (d) => (DB.tipo(d.tipo).v === 'jugar' ? !!d.codigo : DB.tipo(d.tipo).v === 'leer' && d.tipo !== 'revista' && !!(M.esLibro(d.codigo) || d.nombre));
  const duda = (d) => (DB.tipo(d.tipo).v === 'jugar' ? 'Puede ser más de un juego' : 'Hay más de una edición posible');
  /* Lista para elegir edición o juego. Las miniaturas vienen de los catálogos */
  const cand = (e, i) => `<li><button class="cand" data-a="modal" data-x="c${i}"><span class="mini">${e.mini || (e.fotos && e.fotos.length) ? `<img class="ext" src="${esc(e.mini || e.fotos[e.fotos.length - 1])}" alt="" referrerpolicy="no-referrer">` : ico(e.bgg ? 'dice-five' : 'book-open')}</span><span class="fila-t"><b>${esc(e.bgg ? e.nombre : [e.editorial || 'Sin editorial', e.pub.slice(0, 4)].filter(Boolean).join(', '))}</b><small>${esc((e.bgg ? [e.pub.slice(0, 4), e.edic] : [e.edic, e.pags && `${M.num(e.pags)} páginas`, e.alto && `${M.num(e.alto)} cm`]).filter(Boolean).join(' · ')) || '&nbsp;'}</small>${e.bgg || e.exacta ? '' : `<small>${esc(e.nombre)}</small>`}</span></button></li>`;
  function candidatas(c) {
    const it = (l) => `<ul class="filas">${l.map((e) => cand(e, c.l.indexOf(e))).join('')}</ul>`, a = c.l.filter((e) => e.exacta || c.juego), b = c.l.filter((e) => !e.exacta && !c.juego);
    return `${a.length ? `${c.juego ? '' : '<p class="rotulo">Con el mismo código</p>'}${it(a)}` : ''}${b.length ? `<p class="rotulo sep">Otras ediciones</p>${it(b)}` : ''}${c.carga ? '<p class="nada">Buscando…</p>' : c.error ? `<p class="nada">${esc(c.error)}</p>` : !c.l.length ? `<p class="nada">${c.juego ? 'No conozco ese código. Escribe el nombre del juego y pulsa Buscar.' : 'No he encontrado ninguna.'}</p>` : ''}${!c.juego && !c.carga && !c.mas ? btn('masEd', 'magnifying-glass', 'Buscar más ediciones', 'txt') : ''}`;
  }
  const hojaElegir = (r, c) => `<h2>${c.juego ? '¿Qué juego es?' : '¿Cuál es la vuestra?'}</h2><p class="nota-pie">${c.juego ? 'Si no sale en español, elige el mismo juego: podrás cambiar el título después.' : `${esc(M.titulo(r.d))}. Mira el año y las páginas en las primeras hojas del libro.`}</p>${c.juego ? `<div class="busca-fila sep"><input id="q-juego" type="search" placeholder="Nombre del juego" maxlength="100" autocomplete="off" aria-label="Nombre del juego" value="${esc(r.d.nombre)}">${btn('buscaJuego', '', 'Buscar', 'sec')}</div>` : ''}<div id="cands">${candidatas(c)}</div><div class="ops">${c.juego ? btn('modal', 'pencil-simple', 'Ponerle yo el título', 'sec', 'mano') : ''}${btn('modal', '', c.juego ? 'Ahora no' : 'Dejarlo como está', 'txt', c.juego ? '' : 'deja')}</div>`;

  const caras = (c) => (c.carga ? '<p class="nada">Buscando…</p>' : c.l.length ? `<div class="caras-op">${c.l.map((x, i) => `<button data-a="modal" data-x="p${i}"><img class="ext" src="${esc(x.fotos[x.fotos.length - 1])}" alt="" referrerpolicy="no-referrer"><small>${esc(x.src)}</small></button>`).join('')}</div>` : `<p class="nada">${esc(c.error || 'No he encontrado ninguna.')}</p>`);

  /* ---------- editor ---------- */
  function ponFoto(k, id, titulo) {
    return `<div class="pon-foto"><span class="rotulo">${titulo}</span>${id ? `<div class="pf ${k}"><img data-foto="${id}" alt=""></div>` : ''}<div class="fila-btn">${btn('camara', 'camera', 'Foto', 'sec', k)}${btn('galeria', 'image', 'Galería', 'sec', k)}${btn('pegar', 'clipboard-text', 'Pegar', 'sec', k)}</div>${k === 'foto' && DB.tipo(E.ed.d.tipo).v !== 'pasar' && E.ed.d.tipo !== 'revista' ? `<div class="fila-btn">${btn('buscaPortada', 'magnifying-glass', 'Buscar portadas', 'sec')}</div>` : ''}${id ? `<div class="fila-btn">${btn('recortar', 'crop', 'Recortar', 'txt', k)}${btn('quitarFoto', 'trash', 'Quitar', 'txt', k)}</div>` : ''}</div>`;
  }
  const edColor = (d) => `<div class="colores">${M.FAMILIAS.slice(0, 12).map(([n, c], i) => `<button data-a="edColor" data-x="${c}" data-fondo="${c}" class="${M.sobre(c) === '#15171a' ? 'claro' : 'osc'}" aria-label="${n}" aria-pressed="${!!d.color && M.familia(d.color) === i}">${d.color && M.familia(d.color) === i ? ico('check') : ''}</button>`).join('')}</div><div class="color-fila"><i class="muestra grande" data-fondo="${colorV(d)}"></i><span>${d.color ? `${M.FAMILIAS[M.familia(d.color)][0]}${d.colorM ? '' : ', sacado de la foto'}` : 'Sin color'}</span><label class="btn txt">Afinar<input type="color" data-color value="${colorV(d)}" class="oculto"></label>${d.colorM && (d.foto || d.lomo) ? btn('colorFoto', '', 'El de la foto', 'txt') : ''}</div>`;
  const cajaTxt = (p) => [p.alto, p.ancho, p.grosor].map((x) => M.num(x)).join(' × ');
  const edPlats = (d) => { const p = DB.plat(d); return `<div class="campo"><span>Plataforma</span><div class="chips envuelve" id="ed-plat">${DB.ajustes().plats.map((x) => chip('edPlat', x.id, esc(x.n), p === x)).join('')}<button class="chip" data-a="edPlatNueva">${ico('plus')}Nueva</button></div></div>`; };
  const edMed = (d) => {
    const v = DB.tipo(d.tipo).v, pl = DB.plat(d), c = (t, k, e) => `<label class="campo"><span>${t}</span><input data-c="${k}" value="${d[k] ? M.num(d[k]) : ''}" inputmode="decimal" autocomplete="off" maxlength="5">${e ? '<small>≈ estimado</small>' : ''}</label>`;
    return `<div class="tres">${c('Alto (cm)', 'alto', d.estA && d.alto)}${c('Ancho (cm)', 'ancho', false)}${c('Grosor (cm)', 'grosor', d.estG && d.grosor)}</div><div class="chips envuelve peques">${pl && pl.f ? chip('medPlat', '', `Caja de ${esc(pl.n)} <small>${cajaTxt(pl)}</small>`, d.alto === pl.alto && d.ancho === pl.ancho && d.grosor === pl.grosor) : M.FORMATOS[v].map(([n, a, b], i) => chip('formato', i, `${n} <small>${M.num(a)} × ${M.num(b)}</small>`, d.alto === a && d.ancho === b)).join('')}</div>`;
  };
  /* Resultados por el título, debajo de él */
  function sugiere(ed) {
    const g = ed.sug || {}, f = Catalogo.fuente(ed.d); if (!f) return '';
    if (g.trae || g.carga) return `<p class="aviso-fila">${ico('magnifying-glass')}<span>${g.trae ? 'Trayendo los datos…' : 'Buscando por el título…'}</span></p>`;
    if (g.puesto) return `<div class="aviso-fila" role="status">${ico('check-circle')}<span>Datos puestos. ${g.sinFoto ? 'No hay portada.' : f === 'libros' ? 'Comprueba la edición.' : ''}<small>${esc(g.src)}</small></span>${btn('sugDeshacer', '', 'Deshacer', 'txt')}</div>`;
    if (g.l) {
      const n = g.todos ? g.l.length : 5;
      return `<div class="tarjeta sug">${g.l.length ? `<p class="rotulo">¿Es alguno de estos?</p><ul class="filas">${g.l.slice(0, n).map((e, i) => { const c = e.isbn && M.codigo(e.isbn), ya = c && DB.todos('objeto').some((r) => r.d.codigo === c && r.id !== ed.id); return `<li><button class="cand" data-a="sugElegir" data-x="${i}"><span class="mini">${e.fotos.length ? `<img class="ext" src="${esc(e.fotos[e.fotos.length - 1])}" alt="" referrerpolicy="no-referrer">` : ico({ libros: 'book-open', mesa: 'dice-five', video: 'game-controller' }[f])}</span><span class="fila-t"><b>${esc(e.nombre)}</b><small>${esc([e.autor, e.editorial, e.pub.slice(0, 4), e.pags && `${M.num(e.pags)} pág.`].filter(Boolean).join(' · ')) || '&nbsp;'}</small>${ya ? '<small><em>Ya lo tenéis</em></small>' : ''}</span></button></li>`; }).join('')}</ul>` : `<p class="nota-pie">No encuentro «${esc(g.de)}».${f === 'libros' ? ' Prueba a escribir también el autor y busca otra vez.' : ' Prueba con el título original.'}</p>`}
        <div class="fila-btn">${g.l.length > n ? btn('sugMas', '', 'Ver más', 'txt') : ''}${g.l.length ? '' : btn('sugBuscar', 'magnifying-glass', 'Buscar', 'txt')}${btn('sugCerrar', '', g.l.length ? 'Ninguno' : 'Cerrar', 'txt')}</div></div>`;
    }
    return `${g.error ? `<p class="error">${esc(g.error)}</p>` : ''}${btn('sugBuscar', 'magnifying-glass', 'Buscar los datos por el título', 'sec ancho')}`;
  }
  function editor(ed, nuevo) {
    const d = ed.d, t = DB.tipo(d.tipo), pl = DB.plat(d), l = DB.todos('objeto'), datos = (k) => [...new Set(l.flatMap((r) => (k === 'autor' ? String(r.d.autor || '').split(/,\s*/) : [r.d[k]])).filter(Boolean))].sort(M.cmp).slice(0, 400).map((x) => `<option value="${esc(x)}">`).join('');
    const quien = [...new Set(DB.todos('prestamo').map((p) => p.d.quien).filter(Boolean))];
    return `<div class="form"><div class="chips envuelve" id="ed-tipo">${DB.ajustes().tipos.map((x) => chip('edTipo', x.id, esc(x.n), x.id === d.tipo)).join('')}</div>
      ${DB.esVideo(d) ? edPlats(d) : ''}
      ${pl && !(pl.f && pl.d) ? `<p class="nota-pie aire" id="ed-solo">${esc(pl.n)}: solo en ${pl.d ? 'digital' : 'físico'}. Se cambia en Ajustes → Plataformas.</p>` : segm('edFmt', d.fmt, [['f', 'En físico'], ['d', 'En digital']], 'Formato')}
      ${campo('Título', 'nombre', d.nombre, 'maxlength="200"')}<div id="ed-sug">${sugiere(ed)}</div>
      ${d.tipo === 'revista' || d.num ? campo('Número', 'num', d.num, 'maxlength="40"', 'El número o la fecha: 512, enero de 2026…') : ''}
      ${campo(t.v === 'leer' ? 'Autor' : 'Autor o estudio', 'autor', d.autor, 'maxlength="200" list="l-autor"', 'Si hay varios, sepáralos con comas')}
      <label class="campo"><span>Ordenar por este apellido</span><input data-c="orden" value="${esc(d.orden)}" placeholder="${esc(M.apellido(d.autor))}" maxlength="120" autocomplete="off"></label>
      <div class="dos">${campo('Género', 'genero', d.genero, 'maxlength="60" list="l-genero"')}${campo(t.v === 'leer' ? 'Editorial' : 'Editor', 'editorial', d.editorial, 'maxlength="120" list="l-editorial"')}</div>
      ${t.v === 'leer' && d.tipo !== 'revista' ? campo('Edición', 'edic', d.edic, 'maxlength="60"') : ''}
      <div class="dos"><label class="campo"><span>Publicación</span><input data-c="pub" value="${esc(M.fechaTxt(d.pub))}" placeholder="Año o DD/MM/AAAA" inputmode="text" maxlength="10" autocomplete="off"></label><label class="campo"><span>Adquisición</span><input type="date" data-c="adq" value="${esc(d.adq)}"></label></div>
      ${campo(d.fmt === 'd' ? 'Dónde está (Kindle, Steam…)' : 'Dónde está (estantería, habitación…)', 'donde', d.donde, 'maxlength="80" list="l-donde"')}
      <div class="dos">${campo('Código de barras', 'codigo', d.codigo, 'inputmode="numeric" maxlength="18"')}${t.v === 'leer' ? campo('Páginas', 'pags', d.pags || '', 'inputmode="numeric" maxlength="5"') : '<span></span>'}</div>
      ${btn('edBuscar', 'magnifying-glass', 'Buscar los datos del código', 'sec')}
      <div class="tarjeta" id="ed-foto">${ponFoto('foto', d.foto, 'Portada')}</div>
      ${d.fmt === 'd' ? '' : `<div class="tarjeta" id="ed-med"><span class="rotulo">Medidas</span>${edMed(d)}</div><div class="tarjeta" id="ed-lomo">${ponFoto('lomo', d.lomo, 'Foto del lomo (opcional)')}</div>`}
      <div class="tarjeta" id="ed-color"><span class="rotulo">Color del lomo</span>${edColor(d)}</div>
      ${d.fmt === 'd' ? '' : `<div class="tarjeta">${inter('edAjeno', d.ajeno, 'Nos lo han prestado', 'No es nuestro: no suma en las métricas')}${d.ajeno ? `<label class="campo"><span>¿Quién?</span><input data-quien value="${esc(ed.quien)}" maxlength="80" list="l-quien" autocomplete="off"></label><label class="campo"><span>Hay que devolverlo el (opcional)</span><input type="date" data-prev value="${esc(ed.prev)}"></label>` : ''}</div>`}
      <label class="campo"><span>Notas</span><textarea data-c="notas" rows="3" maxlength="3000">${esc(d.notas)}</textarea></label>
</div>
      <datalist id="l-autor">${datos('autor')}</datalist><datalist id="l-genero">${datos('genero')}</datalist><datalist id="l-editorial">${datos('editorial')}</datalist><datalist id="l-donde">${datos('donde')}</datalist><datalist id="l-quien">${quien.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
  }

  /* ---------- escanear ---------- */
  function escanear(s) {
    const tipos = DB.ajustes().tipos.filter((t) => t.v !== 'leer' || t.id === 'revista');
    return `<div class="escucha tarjeta" id="escucha">${ico('barcode')}<h2>Listo para leer</h2><p class="nota-pie">Pasa el lector por el código. Puedes leer uno tras otro.</p><input id="lector" inputmode="none" autocomplete="off" aria-label="Código leído"></div>
      <div id="visor" hidden><video id="video" playsinline muted></video><i class="mira"></i></div>
      <div class="fila-btn">${btn('camaraCodigo', 'camera', s.camara ? 'Cerrar cámara' : 'Usar la cámara', 'sec')}${btn('codigoMano', 'keyboard', 'Escribirlo', 'sec')}</div>
      <div class="campo sep"><span>Si el código no lo aclara, guardarlo en</span><div class="chips envuelve">${tipos.map((t) => chip('tipoEsc', t.id, esc(t.n), L.tipoEsc === t.id)).join('')}</div></div>
      ${DB.tipo(L.tipoEsc).v === 'pasar' && DB.ajustes().plats.some((p) => p.f) ? `<div class="campo"><span>Plataforma</span><div class="chips envuelve">${DB.ajustes().plats.filter((p) => p.f).map((p) => chip('platEsc', p.id, esc(p.n), L.platEsc === p.id)).join('')}</div><small>Vale para todos los que leas. Lo digital se añade a mano.</small></div>` : ''}
      <div class="campo sep"><span>Fecha de adquisición</span>${segm('adqEsc', L.adqEsc, [['hoy', 'Hoy'], ['no', 'Sin fecha']], 'Fecha de adquisición')}<small>Elige «Sin fecha» para dar de alta lo que ya teníais.</small></div>
      <div id="tanda">${tanda(s)}</div>`;
  }
  function tanda(s) {
    if (!s.l.length) return '';
    return `<div class="tit tanda-t"><h2>Leídos ahora</h2><small>${M.plural(s.l.filter((x) => !x.rep).length, 'añadido', 'añadidos')}</small></div><ul class="filas">${s.l.map((x) => {
      const r = DB.uno(x.id); if (!r) return '';
      const m = Catalogo.estado.get(x.id), b = Catalogo.buscando(x.id);
      if (x.rep) return `<li class="rep">${fila(r, 'Ya lo tenéis').slice(4, -5)}${btn('otroEjemplar', 'plus', 'Añadir otro ejemplar', 'txt', x.id)}</li>`;
      const rev = r.d.tipo === 'revista', jug = DB.tipo(r.d.tipo).v === 'jugar', otros = rev && r.d.nombre ? DB.biblioteca().filter((y) => y.d.codigo === r.d.codigo && y.id !== r.id).map((y) => y.d.num).filter(Boolean) : [];
      const bt = b ? '' : rev && (!r.d.nombre || !r.d.num) ? btn('ponerTitulo', 'pencil-simple', r.d.nombre ? 'Poner el número' : 'Poner título y número', 'txt', x.id) : r.d.duda ? btn('elegirEd', 'books', jug ? 'Elegir el juego' : 'Elegir la edición', 'txt', x.id) : !r.d.nombre ? btn(jug ? 'elegirEd' : 'ponerTitulo', jug ? 'magnifying-glass' : 'pencil-simple', jug ? 'Buscar por el nombre' : 'Poner el título', 'txt', x.id) : '';
      return `<li${bt ? ' class="rep"' : ''}>${fila(r, b ? 'Buscando los datos…' : r.d.duda ? `<em>${duda(r.d)}</em>` : !r.d.nombre ? `<em>${esc(m || 'Falta completarlo')}</em>` : otros.length ? `Tenéis también: ${esc(otros.slice(0, 6).join(', '))}` : '').slice(4, -5)}${bt}${!b && !r.d.nombre && !r.d.foto ? btn('fotoPista', 'camera', 'Hacer foto', 'txt', x.id) : ''}</li>`;
    }).join('')}</ul>`;
  }

  /* ---------- préstamos ---------- */
  function prestamos(seg) {
    const l = DB.todos('prestamo').filter((p) => DB.uno(p.d.de)), ab = l.filter((p) => !p.d.hasta), f = ab.filter((p) => !p.d.entra), e = ab.filter((p) => p.d.entra), h = l.filter((p) => p.d.hasta);
    const x = { fuera: f, dentro: e, hist: h }[seg].sort((a, b) => { if (seg === 'hist') return a.d.hasta < b.d.hasta ? 1 : -1; const x = (p) => p.d.prev || `9${p.d.desde || ''}`; return x(a) < x(b) ? -1 : 1; }); // primero, lo que antes tiene que volver
    const v = { fuera: ['hand-arrow-up', 'No habéis prestado nada', 'Con el + elegís qué prestáis y a quién.'], dentro: ['hand-arrow-down', 'No tenéis nada prestado', 'Con el + apuntáis lo que os dejen.'], hist: ['clock-counter-clockwise', 'Todavía no hay historial', 'Aquí queda lo que se ha devuelto.'] }[seg];
    return `${segm('segPre', seg, [['fuera', `Prestados${f.length ? ` (${f.length})` : ''}`], ['dentro', `Nos prestan${e.length ? ` (${e.length})` : ''}`], ['hist', 'Historial']], 'Préstamos')}`
      + (x.length ? `<div class="pres">${x.map((p) => { const r = DB.uno(p.d.de); return `<div class="tarjeta pre-f">${fila(r, `<strong>${esc(p.d.quien || 'Sin nombre')}</strong> · ${seg === 'hist' ? [p.d.desde, p.d.hasta].map(M.fechaTxt).filter(Boolean).join(' – ') : p.d.desde ? M.hace(p.d.desde) : 'sin fecha'}${vuelta(p)}`).slice(4, -5)}${seg === 'hist' ? '' : `<div class="fila-btn">${btn('ponerPrev', 'calendar-blank', p.d.prev ? 'Cambiar fecha' : 'Fecha de vuelta', 'sec', p.id)}${btn('devuelto', 'check', 'Devuelto', 'sec', p.id)}</div>`}</div>`; }).join('')}</div>` : vacio(...v));
  }
  const elegir = (q) => { const l = M.ordenar(filtrar({ ...FILTROS0(), q, pre: 'casa', fmt: 'f' }).filter((r) => !r.d.ajeno), 'nombre').slice(0, 60); return l.length ? lista(l).replace(/data-a="ficha"/g, 'data-a="modal"') : '<p class="nada">Nada coincide.</p>'; };

  /* ---------- métricas ---------- */
  function metricas(tipoM) {
    const base = DB.biblioteca().filter((r) => !r.d.ajeno), tipos = DB.ajustes().tipos.filter((t) => base.some((r) => r.d.tipo === t.id));
    if (!base.length) return vacio('chart-bar', 'Aún no hay nada que contar', 'Las cifras salen al añadir los primeros títulos.');
    const l = base.filter((r) => !tipoM || r.d.tipo === tipoM), m = M.metricas(l, L.quienMet), h = tipoM ? DB.tipo(tipoM).v : '', hechos = h ? M.VERBOS[h].hecho : 'leídos o jugados';
    const videos = l.filter((r) => DB.esVideo(r.d)), campo = L.met === 'plat' && !videos.length ? 'tipo' : L.met, orden = campo === 'plat' ? videos : campo === 'tipo' ? l : M.ordenar(l, campo, campo === 'pub' || campo === 'adq'); let g = M.agrupar(orden, campo, DB.ajustes()[campo === 'plat' ? 'plats' : 'tipos']).map((x) => ({ ...x, m: M.metricas(x.l, L.quienMet) }));
    if (['genero', 'autor', 'tipo', 'plat', 'editorial', 'donde'].includes(campo)) g.sort((a, b) => (!a.k) - (!b.k) || b.m.n - a.m.n || M.cmp(a.n, b.n));
    const cifra = (i, a, b) => `<div class="cifra"><span>${ico(i)}${b}</span><b>${a}</b></div>`, pc = m.n ? Math.round(m.hechos / m.n * 100) : 0;
    return `<div class="chips">${chip('tipoMet', '', 'Todo', !tipoM)}${tipos.map((t) => chip('tipoMet', t.id, esc(t.n), tipoM === t.id)).join('')}</div>
      <div class="cifras">${cifra('books', M.num(m.n), m.n === 1 ? 'Título' : 'Títulos')}${cifra('ruler', M.cmTxt(m), 'Lineales')}${cifra('sort-ascending', M.rango(m), 'Alturas')}${cifra('check-circle', `${m.hechos} <small>de ${m.n}</small>`, hechos[0].toUpperCase() + hechos.slice(1))}</div>
      <div class="avance"><progress max="${m.n}" value="${m.hechos}"></progress><span>${pc} % · ${m.pend} pendientes${m.dejados ? ` · ${M.plural(m.dejados, 'abandonado', 'abandonados')}` : ''}${m.sin ? ` · ${m.sin} sin marcar` : ''}</span></div>
      <div class="campo"><span>Cuenta como hecho si lo ha terminado</span>${segm('quienMet', L.quienMet, NQUIEN(), 'Quién')}</div>
      ${m.est || m.dig ? `<p class="nota-pie aire">${[m.est ? `${M.plural(m.est, 'tiene', 'tienen')} medidas estimadas (≈).` : '', m.dig ? `${M.plural(m.dig, 'está', 'están')} en digital: no ${m.dig === 1 ? 'suma' : 'suman'} centímetros.` : ''].filter(Boolean).join(' ')}</p>` : ''}
      ${lecturas(l, hechos)}
      ${sel('Ver por', 'data-met', campo, [['tipo', 'Tipo'], ...(videos.length ? [['plat', 'Plataforma de los videojuegos']] : []), ['genero', 'Género'], ['autor', 'Autor'], ['editorial', 'Editorial'], ['donde', 'Dónde está'], ['pub', 'Década de publicación'], ['adq', 'Año de adquisición'], ['color', 'Color'], ['alto', 'Tamaño']])}
      <ul class="gmet">${g.slice(0, E.todosMet ? 9999 : 40).map((x) => `<li><button data-a="verGrupo" data-x="${esc(x.k)}"><span class="gm-t">${campo === 'color' && x.k ? `<i class="muestra" data-fondo="${M.FAMILIAS[Number(x.k)][1]}"></i>` : ''}<b>${esc(x.n)}</b><strong>${M.num(x.m.n)}</strong></span><span class="gm-b" data-ancho="${x.m.n / Math.max(...g.map((y) => y.m.n)) * 100}"><i data-ancho="${x.m.hechos / x.m.n * 100}"></i></span><small>${x.m.n > x.m.dig ? `${M.cmTxt(x.m)} · alto ${M.rango(x.m)} · ` : ''}${x.m.hechos} ${hechos} · ${x.m.pend} pend.</small></button></li>`).join('')}</ul>${g.length > 40 && !E.todosMet ? btn('todosMet', '', `Ver los ${g.length}`, 'txt') : ''}`;
  }
  // Terminados por año y autores más leídos
  function lecturas(l, hechos) {
    const h = l.filter((r) => M.hecho(r.d, L.quienMet)); if (!h.length) return '';
    const este = Number(M.hoy().slice(0, 4)), por = {}; let sin = 0;
    for (const r of h) { const a = M.anioFin(r.d, L.quienMet); if (a) por[a] = (por[a] || 0) + 1; else sin++; }
    const con = Object.keys(por).map(Number), des = con.length ? Math.max(Math.min(...con), este - 7) : este, as = con.length ? Array.from({ length: Math.max(este - des + 1, Math.min(4, 8)) }, (_, i) => este - Math.max(este - des + 1, 4) + 1 + i) : [], antes = con.filter((a) => a < as[0]).reduce((x, a) => x + por[a], 0), top = Math.max(1, ...as.map((a) => por[a] || 0));
    const aut = M.agrupar(h.filter((r) => r.d.autor), 'autor', []).sort((a, b) => b.l.length - a.l.length || M.cmp(a.n, b.n)).slice(0, 5), T = hechos[0].toUpperCase() + hechos.slice(1);
    return `<section class="tarjeta"><div class="tit"><h2>${T} por año</h2></div>${as.length ? `<div class="barras">${as.map((a) => `<div class="${a === este ? 'hoy' : ''}"><b>${por[a] || ''}</b><i data-alto="${(por[a] || 0) / top * 96}"></i><small>${a}</small></div>`).join('')}</div>` : '<p class="nota-pie">Pon la fecha en las fichas para ver la gráfica.</p>'}${sin && as.length || antes ? `<p class="nota-pie sep">${[antes ? `${antes} de antes de ${as[0]}.` : '', sin ? `${sin} sin fecha.` : ''].filter(Boolean).join(' ')}</p>` : ''}</section>
      ${aut.length && aut[0].l.length > 1 ? `<section class="tarjeta"><div class="tit"><h2>Autores más ${hechos}</h2></div><ol class="tops">${aut.map((g) => `<li><span>${esc(g.n)}</span><b>${g.l.length}</b></li>`).join('')}</ol></section>` : ''}`;
  }
  const hojaGrupo = (g) => { const m = M.metricas(g.l, L.quienMet); return `<h2>${esc(g.n)}</h2><dl><div><dt>Títulos</dt><dd>${M.num(m.n)}</dd></div><div><dt>Centímetros lineales</dt><dd>${m.n > m.dig ? M.cmTxt(m) : '—'}</dd></div><div><dt>Rango de alturas</dt><dd>${M.rango(m)}</dd></div><div><dt>Leídos o jugados</dt><dd>${m.hechos}</dd></div><div><dt>Pendientes</dt><dd>${m.pend}</dd></div>${m.dejados ? `<div><dt>Abandonados</dt><dd>${m.dejados}</dd></div>` : ''}${m.sin ? `<div><dt>Sin marcar</dt><dd>${m.sin}</dd></div>` : ''}</dl>${m.dig ? `<p class="nota-pie">${M.plural(m.dig, 'está', 'están')} en digital.</p>` : ''}<div class="ops">${btn('modal', '', 'Ver solo este grupo', 'pri', 'ver')}${btn('modal', '', 'Cerrar', 'sec', '')}</div>`; };

  /* ---------- ajustes ---------- */
  const grupo = (i, t, h) => `<section class="tarjeta"><div class="tit"><span class="cuadro">${ico(i)}</span><h2>${t}</h2></div>${h}</section>`;
  const quien = () => `<div class="campo"><span>En este móvil soy</span><div class="chips envuelve">${[1, 2].map((n) => chip('soy', n, esc(DB.ajustes()['p' + n] || `Persona ${n}`), L.quien === n)).join('')}</div></div>`;
  const corregidas = () => { const l = DB.biblioteca().filter((r) => r.d.codigo && r.d.nombre), n = l.filter((r) => M.corregidos(r).length).length; return l.length ? `<p class="nota-pie sep">Habéis corregido ${n} de ${M.plural(l.length, 'ficha con código', 'fichas con código')}.</p>` : ''; };
  /* Papelera y copias de Drive */
  function papelera() {
    const l = DB.papelera();
    if (!l.length) return vacio('trash', 'La papelera está vacía', `Lo que borréis estará aquí ${DB.DIAS_PAPELERA} días, por si os arrepentís.`);
    return `<p class="nota-pie aire">Se puede recuperar durante ${DB.DIAS_PAPELERA} días, con sus fotos y sus préstamos.</p><div class="pres">${l.map((r) => { const q = Math.max(1, Math.ceil((r.t.borrado + DB.DIAS_PAPELERA * 864e5 - Date.now()) / 864e5)); return `<div class="tarjeta pre-f"><div class="fila"><span class="mini">${portada({ autor: '', nombre: '', ...r.d }, true)}</span><span class="fila-t"><b>${esc(M.titulo(r.d))}</b><small>${esc(r.d.autor || DB.tipo(r.d.tipo).n)}</small><small>${q === 1 ? 'Queda 1 día' : `Quedan ${q} días`}</small></span></div>${btn('recuperar', 'arrow-counter-clockwise', 'Recuperar', 'sec ancho', r.id)}</div>`; }).join('')}</div>`;
  }
  function copias(s) {
    const aviso = `<p class="nota-pie aire">Una copia por semana en la carpeta «Alejandría - copias» de vuestro Drive, si ha cambiado algo. Se guardan las 8 últimas.</p>`;
    if (!Sync.lista()) return vacio('cloud-slash', 'Falta conectar la hoja', 'Las copias las hace el script de vuestra hoja de Google.');
    if (L.script < 3) return aviso + `<div class="aviso-fila">${ico('warning')}<span>Falta poner el Codigo.gs nuevo en la hoja. En la ayuda están los pasos.</span></div>`;
    return `${aviso}${s.carga ? '<p class="nada">Mirando…</p>' : ''}${s.error ? `<p class="error">${esc(s.error)}</p>` : ''}${L.copias.length ? `<ul class="tipos tarjeta">${L.copias.map((c) => `<li><button data-a="volverCopia" data-x="${esc(c.nombre)}">${ico('clock-counter-clockwise')}<b>${M.fechaTxt(c.fecha)}</b><small>${M.plural(c.fichas, 'ficha', 'fichas')}</small>${ico('caret-right')}</button></li>`).join('')}</ul><p class="nota-pie aire">Toca una para volver a ella. Antes de cambiar nada, dice qué va a recuperar.</p>` : s.carga ? '' : '<p class="nada">Todavía no hay ninguna.</p>'}`;
  }
  const seguridad = () => grupo('lock-key', 'Seguridad', Bloqueo.activo()
    ? `<p class="nota-pie">Los datos de este móvil están cifrados. El PIN se pide al abrir la app y tras 5 minutos fuera de ella.</p>${Bloqueo.hayHuella || Bloqueo.conHuella() ? inter('huella', Bloqueo.conHuella(), 'Abrir con la huella') : ''}<div class="fila-btn">${btn('cambiarPin', 'pencil-simple', 'Cambiar PIN', 'sec')}${btn('bloquear', 'lock-key', 'Bloquear', 'sec')}</div>${btn('quitarPin', '', 'Quitar el PIN', 'txt')}`
    : `<p class="nota-pie">Con un PIN, los datos y la clave de la hoja se guardan cifrados en este móvil. Cada uno pone el suyo.</p>${btn('ponerPin', 'lock-key', 'Poner un PIN', 'sec ancho')}`);
  function ajustes() {
    const a = DB.ajustes();
    return (Sync.lista() && L.script && L.script < 3 ? `<div class="aviso-fila">${ico('warning')}<span>Falta poner el Codigo.gs nuevo en la hoja. Sin él no se hacen las copias semanales${L.script < 2 ? ' ni se usan la Biblioteca Nacional y el catálogo de juegos' : ''}. En la ayuda están los pasos.</span></div>` : '') + grupo('users', 'Quiénes sois', `<div class="dos"><label class="campo"><span>Persona 1</span><input data-aj="p1" value="${esc(a.p1)}" maxlength="30" autocomplete="off"></label><label class="campo"><span>Persona 2</span><input data-aj="p2" value="${esc(a.p2)}" maxlength="30" autocomplete="off"></label></div><div id="aj-quien">${quien()}</div>`)
      + grupo('device-mobile', 'Compartir entre los dos móviles', `<p class="nota-pie">${Sync.lista() ? (L.ultimo ? `Última vez: ${new Date(L.ultimo).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : 'Todavía no se ha sincronizado') : 'Hace falta una hoja de Google con su script. En la ayuda están los pasos.'}</p>${Sync.error && Sync.lista() ? `<p class="error">${esc(Sync.error)}</p>` : ''}
        <label class="campo"><span>URL del script</span><input data-l="url" value="${esc(L.url)}" placeholder="https://script.google.com/…/exec" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <label class="campo"><span>Clave</span><input type="password" data-l="clave" value="${esc(L.clave)}" autocomplete="off"></label>${btn('sincronizar', 'arrows-clockwise', 'Sincronizar ahora', 'sec ancho')}`)
      + seguridad()
      + grupo('magnifying-glass', 'Buscar los datos de los libros', `<p class="nota-pie">Con una clave gratuita de Google Books se encuentran muchos más. Sin ella se usa sobre todo Open Library.</p><label class="campo"><span>Clave de Google Books (la usáis los dos)</span><input type="password" data-aj="claveLibros" value="${esc(a.claveLibros)}" autocomplete="off"></label>${btn('repasar', 'magnifying-glass', L.rev.length ? `Repasando: quedan ${L.rev.length}` : 'Repasar los libros guardados', 'sec ancho')}${corregidas()}`)
      + grupo('dice-five', 'Juegos de mesa', `<p class="nota-pie">Se buscan en GameUPC, con fichas de BoardGameGeek. El permiso es opcional: añade autores, editorial y medidas, y sirve para buscarlos por el nombre.</p><label class="campo"><span>Permiso (token) de BoardGameGeek</span><input type="password" data-aj="claveBgg" value="${esc(a.claveBgg)}" autocomplete="off"></label>`)
      + grupo('squares-four', 'Tipos', `<ul class="tipos">${a.tipos.map((t) => `<li><button data-a="edTipoLista" data-x="${esc(t.id)}">${ico(M.VERBOS[t.v].ico)}<b>${esc(t.n)}</b><small>${M.VERBOS[t.v].est.filter(Boolean).join(' · ')}</small>${ico('pencil-simple')}</button></li>`).join('')}</ul>${btn('edTipoLista', 'plus', 'Tipo nuevo', 'txt', '')}`)
      + grupo('game-controller', 'Plataformas', `<p class="nota-pie">De los videojuegos, con el tamaño de sus cajas.</p><ul class="tipos">${a.plats.map((p) => `<li><button data-a="edPlatLista" data-x="${esc(p.id)}"><b>${esc(p.n)}</b><small>${p.f ? `${p.d ? '' : 'Solo físico · '}${cajaTxt(p)} cm` : 'Solo digital'}</small>${ico('pencil-simple')}</button></li>`).join('')}</ul>${btn('edPlatLista', 'plus', 'Plataforma nueva', 'txt', '')}`)
      + grupo('sun', 'Aspecto y sonido', `<div class="chips envuelve">${[['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, t]) => chip('tema', k, t, L.tema === k)).join('')}</div>${inter('sonido', L.sonido, 'Pitido al leer un código')}`)
      + grupo('file-text', 'Copias y papelera', `<ul class="tipos"><li><button data-a="ir" data-x="papelera">${ico('trash')}<b>Papelera</b><small>${DB.papelera().length ? M.plural(DB.papelera().length, 'ficha', 'fichas') : 'Vacía'}</small>${ico('caret-right')}</button></li><li><button data-a="copias">${ico('clock-counter-clockwise')}<b>Copias en Drive</b><small>${Sync.errorCopia ? 'La última ha fallado' : L.copias.length ? `Última: ${M.fechaTxt(L.copias[0].fecha)}` : 'Ninguna todavía'}</small>${ico('caret-right')}</button></li></ul><div class="fila-btn">${btn('exportar', 'download-simple', 'Guardar', 'sec')}${btn('importar', 'upload-simple', 'Abrir', 'sec')}</div><p class="nota-pie sep">Un archivo con todas las fichas y las fotos. No incluye las claves y no va cifrado.</p>${btn('borrarTodo', 'trash', 'Borrar los datos de este móvil', 'txt')}`)
      + `<div class="fila-btn">${btn('ir', 'question', 'Ayuda', 'sec', 'ayuda')}</div><p class="version">Alejandría ${E.version}</p>`;
  }
  const ayuda = () => `<div class="tarjeta largo"><h2>Escanear</h2><p>Empareja el lector con el móvil por Bluetooth. Con la app abierta, lee un código en cualquier pantalla: si ya lo tenéis, se abre su ficha; si no, se añade.</p><p>Si no reconoce el lector, comprueba que esté en modo teclado (HID) y que en el teclado del móvil no salga texto suelto al leer.</p><p>También puedes usar la cámara o escribir el número. Sin conexión, los códigos se guardan y sus datos se buscan después.</p></div>
    <div class="tarjeta largo"><h2>Añadir a mano</h2><p>Al escribir el título salen hasta cinco resultados. Al elegir uno se rellena lo que esté vacío, con su portada, y se puede deshacer. En las fichas ya guardadas, usa «Buscar los datos por el título».</p><p>Los libros y cómics se buscan en Google Books y la Biblioteca Nacional; los videojuegos, en Wikipedia; los juegos de mesa, en BoardGameGeek si habéis puesto su permiso y, si no, en Wikipedia. El título que escribas se envía a esos catálogos.</p></div>
    <div class="tarjeta largo"><h2>Videojuegos</h2><p>Cada uno lleva su plataforma y si es físico o digital. Si es físico, se le pone el tamaño de la caja de esa plataforma hasta que escribáis el suyo. Las plataformas y sus tamaños se cambian en Ajustes.</p><p>Si tenéis un juego en dos plataformas, haced una ficha para cada una.</p></div>
    <div class="tarjeta largo"><h2>Ediciones</h2><p>Un mismo ISBN puede tener varias ediciones, con distinto año y páginas. Si hay duda, el libro queda en «ediciones por elegir» con la más reciente puesta. También puedes tocar «Cambiar edición» en cualquier ficha.</p></div>
    <div class="tarjeta largo"><h2>Vuestras correcciones</h2><p>Lo que cambiáis a mano se queda como lo ponéis: la app no lo toca al buscar datos. Si elegís otra edición y hay algo corregido, pregunta antes. Al pie de cada ficha se ve de dónde salen los datos.</p></div>
    <div class="tarjeta largo"><h2>Fichas sin título</h2><p>La lista dice cuándo se añadió cada una y qué se escaneó justo antes y después. Si al escanear algo no aparece, hazle una foto a la portada: es la mejor pista.</p><p>Las novedades tardan en llegar a los catálogos, así que la app las vuelve a buscar una vez por semana. «Buscar en internet» abre Google con el código.</p></div>
    <div class="tarjeta largo"><h2>Leído, fecha y nota</h2><p>La fecha y las estrellas son opcionales. La fecha no se pone sola: si la quieres, toca «Fecha». Vale poner solo el año. Para quitarla, borra el texto.</p><p>El estado se cambia deslizando el marcador o tocando un icono. Lo nuevo entra sin marcar. Para quitar un estado, toca otra vez el que está marcado: lo que está sin marcar no cuenta como pendiente. Si te equivocas, al volver a «Leído» siguen ahí la fecha y la nota.</p><p>Lo abandonado no cuenta como pendiente.</p></div>
    <div class="tarjeta largo"><h2>Juegos de mesa y revistas</h2><p>Si no conoce el código de un juego, búscalo por su nombre. Muchos salen con el título en inglés: cámbialo en la ficha.</p><p>Las revistas suelen llevar el mismo código en todos sus números. Pon el título una vez; después solo hará falta el número.</p></div>
    <div class="tarjeta largo"><h2>Medidas y color</h2><p>El signo ≈ marca lo estimado. El grosor se calcula con las páginas: unas 300 son 2 cm. Al escribir una medida, el signo desaparece.</p><p>El color sale de la portada. Con una foto del lomo se ve el lomo de verdad en la balda.</p></div>
    <div class="tarjeta largo"><h2>Ordenar</h2><p>Por nombre no cuentan los artículos: «El hobbit» va en la H. Por autor se usa el apellido; si no acierta, cámbialo en la ficha.</p><p>En «Separar por grupos», toca el nombre de un grupo para ver sus cifras.</p></div>
    <div class="tarjeta largo"><h2>Carruseles</h2><p>Es la cuarta vista de la biblioteca. Elige 1, 2 o 3 y muévelos con el dedo: no tienen final. Toca el nombre de un carrusel para cambiar qué muestra y por qué se ordena.</p></div>
    <div class="tarjeta largo"><h2>Préstamos</h2><p>Lo que os prestan se ve en la biblioteca hasta que lo devolvéis, pero no suma en las métricas. Después queda en el historial.</p><p>Con fecha de vuelta, lo atrasado se avisa al abrir la app. Con la app cerrada no puede avisar.</p></div>
    <div class="tarjeta largo"><h2>PIN y huella</h2><p>El PIN es de cada móvil y cifra lo que guarda la app en él. Protege si alguien coge tu móvil; no cifra la hoja de Google.</p><p>Si lo olvidas, los datos de ese móvil se borran y se vuelven a traer de la hoja. Tras 5 fallos seguidos hay que esperar.</p></div>
    <div class="tarjeta largo"><h2>Recuperar algo</h2><p>Lo borrado está ${DB.DIAS_PAPELERA} días en la papelera. Además, el script guarda una copia por semana en vuestro Drive. Al volver a una copia, sus fichas quedan como estaban ese día y lo añadido después se conserva.</p></div>
    <div class="tarjeta largo"><h2>Conectar los dos móviles</h2><ol><li>Crea una hoja de Google nueva y vacía con la cuenta que compartís.</li><li>En Extensiones → Apps Script, borra lo que haya y pega el archivo <code>Codigo.gs</code>.</li><li>Escribe en <code>CLAVE</code> una frase de 20 caracteres o más, y guarda.</li><li>Elige la función <code>preparar</code>, pulsa Ejecutar y acepta los permisos.</li><li>En Implementar → Nueva implementación → Aplicación web: ejecutar como «Yo» y acceso «Cualquier usuario».</li><li>Pon la URL y la clave en Ajustes, en los dos móviles.</li></ol><p><b>Para cambiar el script por uno nuevo:</b> copia antes tu <code>CLAVE</code>, pega el archivo nuevo encima, vuelve a poner la clave y guarda. Después, Implementar → Gestionar implementaciones → lápiz → Versión: «Nueva versión» → Implementar. La URL no cambia.</p><p>La hoja es solo para mirar: lo que se escriba en ella no llega a la app.</p></div>
    <div class="tarjeta largo"><h2>Clave de Google Books</h2><ol><li>Entra en <code>console.cloud.google.com</code> y crea un proyecto.</li><li>En APIs y servicios → Biblioteca, busca «Books API» y habilítala.</li><li>En Credenciales → Crear credenciales → Clave de API, copia la clave y pégala en Ajustes.</li><li>Limita la clave a «Books API», por si acaso.</li></ol></div>
    <div class="tarjeta largo"><h2>Qué sale del móvil</h2><p>Al escanear solo se envía el código: a la Biblioteca Nacional, Google Books y Open Library si es un libro, y a GameUPC o UPCitemdb si no lo es. El resto va únicamente a vuestra hoja.</p><p>La Biblioteca Nacional, GameUPC y BoardGameGeek se consultan a través de vuestra hoja. Al buscar por nombre o pedir más ediciones, también se envían el título y el autor.</p></div>`;

  return { sugiere, pieEstado, papelera, copias, caras, candidatas, hojaElegir, caraCarrusel, cfgCar, FILTROS0, filtrar, biblioteca, resultados, tira, listaFiltros, ficha, editor, ponFoto, edColor, edMed, escanear, tanda, prestamos, elegir, metricas, hojaGrupo, ajustes, quien, ayuda, btn, chip, inter, segm, persona };
})();
