'use strict';
/* Alejandría · PIN de 6 cifras y huella. La clave de los datos solo se abre aquí y vive en memoria */
const Bloqueo = (() => {
  const K = { pin: 'alejandria-cripto-pin', huella: 'alejandria-cripto-huella', fallos: 'alejandria-pin-fallos' };
  const obj = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const sobrePin = () => { const s = obj(K.pin); return s && typeof s.sal === 'string' && typeof s.dek === 'string' && s.iter >= 1e5 && s.iter <= 5e6 ? s : null; };
  const activo = () => localStorage.getItem(K.pin) !== null;
  const conHuella = () => { const s = obj(K.huella); return !!(s && typeof s.cred === 'string' && typeof s.dek === 'string'); };
  let hayHuella = false;
  const mirarHuella = async () => { hayHuella = await Huella.disponible(); return hayHuella; };

  /* A partir del quinto fallo hay que esperar: 1, 2, 4, 8 y 15 minutos */
  const fallos = () => { const f = obj(K.fallos) || {}; return { n: Number.isInteger(f.n) && f.n > 0 ? f.n : 0, hasta: Number.isFinite(f.hasta) ? Math.min(f.hasta, Date.now() + 9e5) : 0 }; };
  const espera = () => Math.max(0, Math.ceil((fallos().hasta - Date.now()) / 1000));
  const textoEspera = (s) => `Demasiados fallos. Prueba dentro de ${s > 60 ? `${Math.ceil(s / 60)} minutos` : `${s} segundos`}`;
  async function probar(pin, extraible) {
    if (espera()) throw new Error(textoEspera(espera()));
    const s = sobrePin(); if (!s) throw new Error('Los datos del PIN están dañados');
    try { const k = await Cripto.abrir(s, pin, extraible); localStorage.removeItem(K.fallos); return k; } catch (e) {
      const n = fallos().n + 1; localStorage.setItem(K.fallos, JSON.stringify({ n, hasta: n >= 5 ? Date.now() + Math.min(15, 2 ** (n - 5)) * 60000 : 0 }));
      throw new Error(n >= 5 ? textoEspera(espera()) : `PIN incorrecto. ${5 - n === 1 ? 'Queda 1 intento' : `Quedan ${5 - n} intentos`} antes de tener que esperar`);
    }
  }

  const panel = (msg, huella) => `<p class="bl-msg" role="status">${M.esc(msg)}</p><div class="bl-puntos" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
    <div class="bl-teclas">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join('')}${huella ? `<button data-h="1" aria-label="Usar la huella">${ico('fingerprint-simple')}</button>` : '<span></span>'}<button data-n="0">0</button><button data-b="1" aria-label="Borrar">${ico('backspace')}</button></div>`;
  // listo(pin, decir) recibe las 6 cifras; mientras trabaja, el teclado espera
  function atender(raiz, listo, huella) {
    let pin = '', ocupado = false;
    const puntos = () => raiz.querySelectorAll('.bl-puntos i').forEach((p, i) => p.classList.toggle('on', i < pin.length));
    const decir = (t, mal) => { const m = raiz.querySelector('.bl-msg'); if (m) { m.textContent = t; m.classList.toggle('error', !!mal); } if (mal && navigator.vibrate) navigator.vibrate([60, 60, 60]); };
    raiz.querySelector('.bl-teclas').addEventListener('click', async (ev) => {
      const b = ev.target.closest('button'); if (!b || ocupado) return; b.blur();
      if (b.dataset.h) { huella(decir); return; }
      if (b.dataset.b) { pin = pin.slice(0, -1); puntos(); return; }
      pin += b.dataset.n; puntos(); if (pin.length < 6) return;
      ocupado = true; const p = pin; try { await listo(p, decir); } catch (e) { decir(e.message, true); } pin = ''; ocupado = false; puntos();
    });
    return decir;
  }

  /* ---------- al abrir la app ---------- */
  let cerrada = false;
  function pedir() {
    cerrada = true;
    return new Promise((ok) => {
      const el = document.createElement('div'); el.id = 'bloqueo'; document.body.appendChild(el); document.body.classList.add('bloqueada');
      const abrir = (k) => { cerrada = false; el.remove(); document.body.classList.remove('bloqueada'); ok(k); };
      const cab = '<img src="icon-192.png" alt=""><h1>Alejandría</h1>';
      const conDedo = async (decir, sola) => {
        try { decir('Pon el dedo en el sensor…'); abrir(await Huella.abrir(obj(K.huella))); } catch (e) { if (cerrada) decir(e && e.name === 'NotAllowedError' ? (sola ? 'Escribe tu PIN o toca la huella' : 'Huella cancelada. Escribe tu PIN') : 'La huella ha fallado. Escribe tu PIN y vuelve a activarla en Ajustes', !sola); }
      };
      async function teclas() {
        const h = conHuella() && await mirarHuella(), s = espera();
        el.innerHTML = `${cab}${panel(s ? textoEspera(s) : sobrePin() ? 'Escribe tu PIN' : 'Los datos del PIN están dañados', h)}<button class="btn txt" data-olvido="1">He olvidado el PIN</button>`;
        const decir = atender(el, async (p, d) => { d('Abriendo…'); abrir(await probar(p, false)); }, (d) => conDedo(d));
        el.querySelector('[data-olvido]').addEventListener('click', olvido);
        if (h) setTimeout(() => { if (cerrada) conDedo(decir, true); }, 300);
      }
      function olvido() {
        el.innerHTML = `${cab}<div class="bl-olvido"><h2>He olvidado el PIN</h2><p>Sin el PIN no se pueden leer los datos de este móvil. Se borran y se vuelven a traer de vuestra hoja.</p><p>Se pierde lo que este móvil no hubiera enviado aún. Si no estaba conectado con la hoja, se pierde todo.</p><p>Después harán falta la URL y la clave del script. Las dos están en la hoja, en Extensiones → Apps Script.</p><button class="btn pri" data-no="1">Volver al PIN</button><button class="btn sec" data-si="1">Borrar y empezar de nuevo</button></div>`;
        el.querySelector('[data-no]').addEventListener('click', teclas);
        let seguro = false; el.querySelector('[data-si]').addEventListener('click', async (ev) => { if (!seguro) { seguro = true; ev.target.textContent = 'Toca otra vez para borrar'; return; } ev.target.disabled = true; await DB.borrarTodo(); location.reload(); });
      }
      teclas();
    });
  }

  /* ---------- desde Ajustes ---------- */
  async function guardarPin(k, pin) { localStorage.setItem(K.pin, JSON.stringify(await Cripto.sobre(k, pin))); localStorage.removeItem(K.fallos); }
  // Primero el sobre y después los datos: si se corta, al volver a abrir se termina
  async function poner(pin) { const k = await Cripto.nuevaDek(); await guardarPin(k, pin); await DB.recifrar(await Cripto.abrir(sobrePin(), pin, false)); }
  const cambiar = (k, pin) => guardarPin(k, pin);
  async function quitar() { await DB.recifrar(null); Object.values(K).forEach((x) => localStorage.removeItem(x)); }
  async function ponerHuella(k) { localStorage.setItem(K.huella, JSON.stringify(await Huella.registrar(k))); }
  const quitarHuella = () => localStorage.removeItem(K.huella);

  // Mientras está cerrada, el lector de códigos no puede teclear en ella
  addEventListener('keydown', (ev) => { if (!cerrada) return; if (/^(\d|Enter)$/.test(ev.key)) ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
  return { activo, conHuella, mirarHuella, get hayHuella() { return hayHuella; }, get cerrada() { return cerrada; }, probar, panel, atender, pedir, poner, cambiar, quitar, ponerHuella, quitarHuella };
})();
