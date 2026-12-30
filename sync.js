'use strict';
/* Alejandría · sincronización en los dos sentidos con la hoja de Google */
const Sync = (() => {
  let enMarcha = null, repetir = false, reloj = 0, error = '';
  let avisa = () => {}, llegaron = () => {};
  const L = DB.local;
  const lista = () => !!(L.url && L.clave);

  const a64 = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  function de64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }

  async function llamar(datos) {
    let r;
    try { r = await fetch(L.url, { method: 'POST', body: JSON.stringify({ ...datos, clave: L.clave }), redirect: 'follow' }); } catch (e) { throw new Error(navigator.onLine ? 'No se pudo llegar a la hoja. Revisa la URL' : 'Sin conexión'); }
    let j; try { j = await r.json(); } catch (e) { throw new Error('La respuesta no es del script. Revisa la URL y que el acceso sea «Cualquier usuario»'); }
    if (j && /Acción desconocida/.test(j.error)) throw new Error('Falta poner el Codigo.gs nuevo en la hoja');
    if (!j || !j.ok) throw new Error(j && j.error ? String(j.error).slice(0, 200) : 'El script ha dado un error');
    return j;
  }

  async function pasada() {
    // 1. fotos nuevas, antes que los datos que las usan
    const usadas = DB.fotosUsadas();
    let lote = [], peso = 0;
    const sube = async () => { if (!lote.length) return; await llamar({ accion: 'subirFotos', fotos: lote }); for (const f of lote) await DB.fotoSubida(f.id); lote = []; peso = 0; };
    for (const id of await DB.idsFotos()) {
      const f = usadas.has(id) ? await DB.foto(id) : null;
      if (f && !f.subida) { const datos = await a64(f.blob); lote.push({ id, datos }); peso += datos.length; if (lote.length >= 6 || peso > 3e6) await sube(); }
    }
    await sube();
    // 2. cambios de aquí y de allí
    let hay = false;
    for (;;) {
      const l = DB.pendientes().slice(0, 100);
      const j = await llamar({ accion: 'sync', desde: L.seq, hoja: L.hoja, cambios: l.map((r) => ({ id: r.id, col: r.col, creado: r.creado, d: r.d, t: r.t })) });
      if (L.hoja && j.hoja !== L.hoja) { L.hoja = String(j.hoja).slice(0, 200); L.seq = 0; DB.guardarLocal(); await DB.reenviarTodo(); return pasada(); }
      L.hoja = String(j.hoja).slice(0, 200);
      if (l.length) await DB.enviados(l);
      if (Array.isArray(j.cambios) && await DB.mezclar(j.cambios)) hay = true;
      L.seq = Number(j.seq) || 0; L.script = Number(j.script) || 0; L.ultimo = Date.now(); DB.guardarLocal();
      if (l.length < 100 && !j.mas) break;
    }
    if (hay) llegaron();
    // 3. fotos que faltan en este móvil
    const tengo = new Set(await DB.idsFotos()), faltan = [...DB.fotosUsadas()].filter((id) => !tengo.has(id)); let nuevas = 0;
    for (let i = 0; i < faltan.length; i += 8) {
      const j = await llamar({ accion: 'bajarFotos', ids: faltan.slice(i, i + 8) });
      for (const f of Array.isArray(j.fotos) ? j.fotos : []) if (f && faltan.includes(f.id) && typeof f.datos === 'string') { try { await DB.ponerFoto(de64(f.datos), f.id, true); nuevas++; } catch (e) { /* una foto dañada no para las demás */ } }
      if (nuevas && i % 40 === 0) llegaron();
    }
    if (nuevas) llegaron();
    // 4. copia semanal: la hace el script si toca; aquí solo se le pregunta una vez al día
    if (L.script >= 3 && Math.abs(Date.now() - L.copiaVista) > 864e5) await verCopias().then(() => { errorCopia = ''; }, (e) => { errorCopia = e.message; });
  }
  let errorCopia = '';
  async function verCopias() { const j = await llamar({ accion: 'copia' }); L.copias = (Array.isArray(j.copias) ? j.copias : []).map(M.copia).filter(Boolean).slice(0, 8); L.copiaVista = Date.now(); DB.guardarLocal(); }

  function ya() {
    if (!lista()) return Promise.resolve(false);
    if (enMarcha) { repetir = true; return enMarcha; }
    clearTimeout(reloj);
    enMarcha = (async () => {
      try { do { repetir = false; avisa(); await pasada(); } while (repetir); error = ''; return true; } catch (e) { error = e.message; return false; } finally { enMarcha = null; avisa(); }
    })();
    avisa();
    return enMarcha;
  }
  const luego = () => { avisa(); if (!lista()) return; clearTimeout(reloj); reloj = setTimeout(ya, 4000); };
  return { verCopias, get errorCopia() { return errorCopia; }, ya, luego, lista, llamar, a64, de64, get error() { return error; }, get activa() { return !!enMarcha; }, set avisa(f) { avisa = f; }, set llegaron(f) { llegaron = f; } };
})();
