'use strict';
const D = DATA, C = D.config, $ = (s, e = document) => e.querySelector(s), app = $('#app'), nav = $('#nav'), P = new URLSearchParams(location.search);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('RODAL' + t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const LS = { get: (k, d) => { try { return (v => v == null ? d : v)(JSON.parse(localStorage.getItem('rodal_' + k))) } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem('rodal_' + k, JSON.stringify(v)) } catch (e) {} } };
const FB = C.firebase, fb = (p, m, b) => FB ? fetch(`${FB}/rodal/${p}.json`, { method: m || 'GET', body: b === undefined ? undefined : JSON.stringify(b) }) : Promise.resolve();
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('rodal') : null;
const sfx = a => `assets/audio/sfx/${a.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}.mp3`;

/* ---------- nieve ---------- */
(() => { const c = $('#snow'), x = c.getContext('2d'); let w, h; const f = [], r = () => { w = c.width = innerWidth; h = c.height = innerHeight }; r(); addEventListener('resize', r);
  for (let i = 0; i < 90; i++) f.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.4 + .6, v: Math.random() * .8 + .3, d: Math.random() * 6 });
  (function t() { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(150,185,225,.85)'; f.forEach(s => { s.y += s.v; s.x += Math.sin((s.y + s.d) / 40) * .4; if (s.y > h) { s.y = -5; s.x = Math.random() * w } x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill() }); requestAnimationFrame(t) })() })();

/* ---------- audio ---------- */
function beep(sec) { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(1, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + sec); o.start(); o.stop(a.currentTime + sec) } catch (e) {} }
function sonido(src, vol, sec) { const au = new Audio(src); au.volume = vol; au.onerror = () => beep(sec || 1); au.play().catch(() => {}); if (sec) setTimeout(() => au.pause(), sec * 1000); return au }

/* ---------- tonos de teléfono (Web Audio, sin archivos) ---------- */
let AC; const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336] };
function tono(fr, ms, vol = .2, cuando = 0) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
  const t = AC.currentTime + cuando, g = AC.createGain(); g.connect(AC.destination); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000);
  fr.forEach(f => { const o = AC.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + ms / 1000) }) } catch (e) {} }

/* ---------- componentes ---------- */
const gorro = '<svg class="gorro" viewBox="0 0 120 90" aria-hidden="true"><path d="M14 74C20 30 52 6 98 14c-26 6-22 34-30 60z" fill="#c8282f"/><path d="M8 70h96a8 8 0 0 1 0 16H8a8 8 0 0 1 0-16z" fill="#fff" stroke="#e6ddd0"/><circle cx="100" cy="14" r="10" fill="#fff" stroke="#e6ddd0"/></svg>';
function keypad(len, cb) {
  const w = document.createElement('div'); let v = '';
  w.innerHTML = `<div class="dig"></div><div class="err"></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '←', 0, 'OK'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`;
  const dg = $('.dig', w), er = $('.err', w), draw = () => dg.innerHTML = Array.from({ length: len }, (_, i) => `<i class="${i === v.length ? 'on' : ''}">${v[i] || ''}</i>`).join(''); draw();
  w.onclick = async e => { const k = e.target.dataset && e.target.dataset.k; if (k === undefined) return; er.textContent = '';
    if (k === '←') v = v.slice(0, -1); else if (k === 'OK') { if (v.length < len) er.textContent = `Faltan ${len - v.length} dígitos`; else if (!(await cb(v))) { er.textContent = 'Código incorrecto'; v = '' } } else if (v.length < len) v += k; draw() };
  return w;
}
const PENAL = C.penalizacion == null ? 20 : C.penalizacion; // segundos de bloqueo tras cada fallo
/* ---------- candado telefónico propio: <div class="tel" data-id data-h data-msg [data-len] [data-audio]> ---------- */
function telefono(el) {
  const id = el.dataset.id, len = +el.dataset.len || 4, msg = el.dataset.msg || '', aud = el.dataset.audio || '', clave = `${S.u}-${id}`, hecho = LS.get('tel', {});
  const hablar = () => { const voz = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(msg); u.lang = 'es-ES'; u.rate = .95; speechSynthesis.speak(u) } catch (e) {} };
    if (aud) { const a = new Audio(aud); a.onerror = voz; a.play().catch(voz) } else voz() };
  const abierto = auto => { el.innerHTML = `<div class="glass tel-res"><p class="peq">Llamada conectada</p><p class="enun">${msg}</p><button class="sec" id="tel-oir">Escuchar el mensaje</button></div>`;
    $('#tel-oir', el).onclick = hablar; if (auto) hablar() };
  if (hecho[clave]) return abierto(false);
  el.innerHTML = '<p class="peq" style="text-align:center">Marca el número en el teléfono</p>';
  const kp = keypad(len, async v => { if (await sha(`TEL-${id}-${v}`) !== el.dataset.h) { tono([200], 350, .25); return false }
    el.innerHTML = '<p class="peq" style="text-align:center">Llamando…</p>'; tono([425], 900, .15); tono([425], 900, .15, 1.4); await sleep(2800);
    tono([880], 150); tono([1320], 350, .2, .15); hecho[clave] = 1; LS.set('tel', hecho); abierto(true); return true });
  kp.addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.k; if (k !== undefined && DTMF[k]) tono(DTMF[k], 130) });
  el.append(kp);
}
const S = { u: LS.get('u', null), lib: LS.get('lib', {}), done: LS.get('done', false), bad: LS.get('bad', {}), lock: LS.get('lock', 0), pin: LS.get('pin', ''), bs: 'login', v: 'inicio', n: 1, sel: null };
S.v = S.u ? 'exp' : 'inicio';
const guardar = () => { LS.set('u', S.u); LS.set('lib', S.lib); LS.set('done', S.done); LS.set('bad', S.bad); LS.set('lock', S.lock); LS.set('pin', S.pin) };
const go = (v, n) => { S.v = v; if (n) S.n = n; draw(); scrollTo(0, 0) };
const carpeta = (a, abierta) => `<${abierta ? 'div' : 'button'} class="carpeta ${abierta ? 'open' : ''}" ${abierta ? '' : `data-c="${a.id}"`}><i class="tab">Agente</i><span class="sello">CONFIDENCIAL</span><b>${a.nombre}</b><small>${a.rango}</small></${abierta ? 'div' : 'button'}>`;

/* ---------- vistas ---------- */
const V = {
  inicio: () => `<header class="cab">${gorro}<p class="peq">Archivo secreto de agentes</p><h1>Agencia <span class="rojo">El Rodal</span></h1><p class="sub">${C.caso}</p></header>
    <p class="peq" style="text-align:center">Toca tu carpeta</p><div class="carpetas">${D.agentes.map(a => carpeta(a)).join('')}</div>`,
  login: () => { const a = D.agentes.find(x => x.id === (S.sel || P.get('a')));
    return `<section class="abierta"><button class="sec" id="atras">‹ Carpetas</button>${carpeta(a, true)}<p class="peq">Introduce tu código secreto de 4 dígitos</p><div id="kp"></div></section>` },
  exp: () => { const a = D.agentes.find(x => x.id === S.u); return `<span class="sello">CONFIDENCIAL</span><h2>Expediente · Agente ${a.nombre}</h2><p class="rojo">${a.rango}</p>
    <div class="glass enun">${D.historia}</div><div class="glass"><h3>Sospechosos</h3>${D.sospechosos.map(s => `<div class="ficha"><div><b>${s.n}</b><br><span class="peq">${s.q}</span><br>${s.d}</div></div>`).join('')}</div>
    <div class="glass"><p>Tu primera pista está en <b>${D.salas[0].nombre}</b>. Busca la tarjeta con tu nombre y escanea su código. Apunta cada código que consigas en tu medio folio.</p></div>` },
  sala: () => { const n = S.n, s = D.salas[n - 1], a = D.acertijos[`${S.u}-${n}`];
    if (n > 1 && !S.lib[n - 1]) return `<div class="glass"><h2>Aún no</h2><p>Primero resuelve la sala anterior: <b>${D.salas[n - 2].nombre}</b>.</p></div>`;
    return `<p class="peq">Sala ${n} · ${s.nombre}</p><h2>${a.tipo}</h2><div class="glass enun">${a.enun.replace(/<iframe /g, '<iframe allow="autoplay; fullscreen" ')}</div>
      <div id="ops">${a.opc.map((o, i) => `<button class="opc" data-i="${i}">${o.t}<b>${o.c}</b></button>`).join('')}</div><div id="res"></div>` },
  lib: () => { const c = D.salas.map(s => S.lib[s.n] || '····'); return `<h2>Libreta del detective</h2><div class="glass">${D.salas.map((s, i) => `<div class="ficha"><span class="peq">Código ${i + 1}</span><b style="margin-left:auto;font:700 1.5rem ui-monospace">${c[i]}</b></div>`).join('')}</div>
    <p class="enun">Apunta estos códigos en tu medio folio con el boli.</p>` },
  acusar: () => BANCO.acusar(),
  banco: () => BANCO.vista()
};
let cdT;
/* Marca las opciones falladas y bloquea todo con cuenta atrás mientras dure la penalización (se guarda, así que recargar no la salta) */
function aplicarSala() {
  clearInterval(cdT); const n = S.n, bad = S.bad[n] || [], bs = document.querySelectorAll('.opc[data-i]'), res = $('#res'); if (!bs.length || S.lib[n]) return;
  const pinta = () => { const resta = Math.ceil((S.lock - Date.now()) / 1000), bloq = resta > 0;
    bs.forEach((b, i) => { const mal = bad.includes(i); b.classList.toggle('mal', mal); b.disabled = bloq || mal });
    if (bloq) res.innerHTML = `<p class="err">Esa no es. Espera <b>${resta}</b> s antes de volver a intentarlo.</p>`;
    else { clearInterval(cdT); res.innerHTML = bad.length ? '<p class="err">Piénsalo otra vez.</p>' : '' } };
  pinta(); if (S.lock > Date.now()) cdT = setInterval(pinta, 250);
}
function draw() {
  app.innerHTML = V[S.v](); nav.hidden = !S.u || ['inicio', 'login'].includes(S.v);
  nav.innerHTML = [['exp', 'Expediente'], ['lib', 'Libreta'], ['acusar', S.pin ? 'Rescate' : 'Acusar'], ...(S.pin && !S.done ? [['banco', 'Banco']] : [])].map(([k, t]) => `<button data-v="${k}" class="${S.v === k ? 'on' : ''}">${t}</button>`).join('');
  document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.sel = b.dataset.c; go('login') });
  const at = $('#atras'); if (at) at.onclick = () => { S.sel = null; go('inicio') };
  const kp = $('#kp'); if (kp && S.v === 'login') kp.append(keypad(4, async v => { const a = D.agentes.find(x => x.id === (S.sel || P.get('a')));
    if (a && await sha(`${a.id}-A-${v}`) === a.h) { if (S.u !== a.id) { S.lib = {}; S.done = false; S.bad = {}; S.lock = 0; S.pin = ''; S.bs = 'login'; BANCO.cred = null } S.u = a.id; S.sel = null; guardar(); go(P.get('s') ? 'sala' : 'exp', +P.get('s') || 1); return true } return false }));
  if (kp && S.v === 'acusar') kp.append(keypad(16, async v => { if (await sha(`${S.u}-F-${v}`) !== D.final[S.u]) return false; S.pin = v; S.bs = 'login'; guardar(); await BANCO.load(S.u, v); go('acusar'); return true }));
  document.querySelectorAll('.opc[data-i]').forEach(b => b.onclick = async () => { if (Date.now() < S.lock) return; const n = S.n, a = D.acertijos[`${S.u}-${n}`], o = a.opc[+b.dataset.i];
    if (await sha(`${S.u}-${n}-${o.c}`) === a.ok) { clearInterval(cdT); S.lib[n] = o.c; guardar(); b.classList.add('bien'); document.querySelectorAll('.opc').forEach(x => x.disabled = true);
      $('#res').innerHTML = `<div class="glass"><p class="msg">${D.salas[n - 1].msg}</p><p>Apunta tu código: <b class="rojo" style="font-size:1.6rem">${o.c}</b></p></div>` }
    else { (S.bad[n] = S.bad[n] || []).push(+b.dataset.i); S.lock = Date.now() + PENAL * 1000; guardar(); aplicarSala() } });
  if (S.v === 'sala') { aplicarSala(); document.querySelectorAll('.tel').forEach(telefono) }
  BANCO.bind();
}
nav.onclick = e => { const v = e.target.dataset.v; if (v) go(v) };
const pendList = () => { const p = LS.get('pend', []); return (Array.isArray(p) ? p : p ? [p] : []).map(x => typeof x === 'string' ? { id: x, t: Date.now() } : x) };
async function registrar(id, t = Date.now()) {
  if (!FB) { const f = LS.get('fin', {}); if (!f[id]) f[id] = { t }; LS.set('fin', f); bc && bc.postMessage('fin'); return true }
  try { const g = await fb('fin/' + id); if (!g.ok) throw 0; const prev = await g.json();
    if (!prev) { const r = await fb('fin/' + id, 'PUT', { t }); if (!r.ok) throw 0 }
    LS.set('pend', pendList().filter(x => x.id !== id)); return true }
  catch (e) { LS.set('pend', [...pendList().filter(x => x.id !== id), { id, t }]); return false } }
let reint = false;
setInterval(async () => { if (reint) return; reint = true; for (const p of pendList()) await registrar(p.id, p.t); reint = false }, 4000);

/* ---------- MODO TELE (index.html?tv) ---------- */
function tele() {
  document.body.classList.add('tv');
  app.innerHTML = `<div id="reloj">${C.minutos}:00</div><div id="rank"></div><div id="anuncio"></div><div id="cinta">Investigación en curso…</div>
    <div id="ctl"><button id="bi">Iniciar</button><button id="bp">Pausar</button><button id="bf">Finalizar</button><button id="br">Registrar a mano</button></div><div id="modal"></div>`;
  const T = LS.get('tv', { start: 0, ms: 0, t0: 0, run: false, fin: false });
  let st = {}, shown = LS.get('shown', []), seen = new Set(shown), queue = [], busy = false, first = true, music, sig = '';
  const salvar = () => LS.set('tv', T), elapsed = () => T.ms + (T.run ? Date.now() - T.t0 : 0);
  const orden = () => Object.entries(st.fin || {}).filter(([, v]) => v && v.t >= T.start - 2000).sort((a, b) => a[1].t - b[1].t).map(x => x[0]);
  const nombre = id => D.agentes.find(x => x.id === id).nombre;
  const musica = () => { if (!music) { music = sonido(C.musica, C.volMusica); music.loop = true } else music.play().catch(() => {}) };
  function pintar() {
    const mini = shown.length > 0; $('#reloj').classList.toggle('mini', mini); $('#rank').classList.toggle('mini', mini);
    const s = shown.join(); if (s === sig) return; const prev = sig ? sig.split(',') : []; sig = s;
    const fila = (id, i, n) => `<div class="fila${n ? ' nueva' : ''}"><em>${i + 1}º</em>${nombre(id)}<span>Consigna <b>${C.consigna === 'PUESTO' ? i + 1 : D.agentes.find(x => x.id === id).capsula}</b></span></div>`, R = $('#rank');
    if (shown.length > prev.length && prev.every((x, i) => x === shown[i])) R.insertAdjacentHTML('beforeend', shown.slice(prev.length).map((id, k) => fila(id, prev.length + k, true)).join(''));
    else R.innerHTML = shown.map((id, i) => fila(id, i, false)).join('');
    $('#cinta').textContent = shown.length ? `Va ganando: ${nombre(shown[0])}${shown.length > 1 ? ' · Les siguen: ' + shown.slice(1).map(nombre).join(', ') : ''}` : 'Investigación en curso…';
  }
  async function cola() { if (busy) return; busy = true; while (queue.length) { const id = queue.shift(), a = D.agentes.find(x => x.id === id), pos = shown.length + 1;
      sonido(C.timbre, 1, C.segTimbre); await sleep(C.segTimbre * 1000);
      const cons = C.consigna === 'PUESTO' ? pos : a.capsula; $('#anuncio').innerHTML = `<div><p class="peq">Agencia El Rodal</p><h1>${pos === 1 ? a.nombre.toUpperCase() + ' HA GANADO' : a.nombre + ' ha quedado nº ' + pos}</h1><p>Tu consigna: <b class="oro">${cons}</b></p></div>`;
      $('#anuncio').classList.add('on'); if (music) music.volume = .06; sonido(sfx(a), 1, C.segAnuncio); await sleep(C.segAnuncio * 1000); $('#anuncio').classList.remove('on'); if (music) music.volume = C.volMusica;
      shown.push(id); LS.set('shown', shown); pintar() } busy = false }
  function sync() { if (!T.start || T.fin) return; for (const id of orden()) if (!seen.has(id)) { seen.add(id); if (first) { shown.push(id); LS.set('shown', shown) } else queue.push(id) } first = false; pintar(); cola() }
  const apply = ev => { const { path, data } = JSON.parse(ev.data); if (path === '/') st = data || {}; else { const p = path.split('/').filter(Boolean); let o = st; p.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); o[p[p.length - 1]] = data } sync() };
  if (FB) { const es = new EventSource(`${FB}/rodal.json`); es.addEventListener('put', apply); es.addEventListener('patch', apply) } else { const rd = () => { st = { fin: LS.get('fin', {}) }; sync() }; setInterval(rd, 1000); bc && (bc.onmessage = rd) }
  function estado() { $('#bi').disabled = T.run; $('#bi').textContent = T.start && !T.run && !T.fin ? 'Reanudar' : 'Iniciar'; $('#bp').disabled = !T.run; $('#bf').disabled = !T.start || T.fin; $('#br').disabled = !T.start || T.fin;
    $('#reloj').classList.toggle('pausa', !!T.start && !T.run && !T.fin) }
  function reloj() { const r = Math.max(0, C.minutos * 60 - Math.floor(elapsed() / 1000)); $('#reloj').textContent = T.start && !r ? 'FIN' : `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` } setInterval(reloj, 250);
  $('#bi').onclick = async () => {
    if (!T.start || T.fin) { Object.assign(T, { start: Date.now(), ms: 0, t0: Date.now(), run: true, fin: false }); shown = []; seen = new Set(); LS.set('shown', []); first = false; st = {}; sig = '#'; pintar(); $('#anuncio').classList.remove('on');
      if (music) { music.currentTime = 0; music.play().catch(() => {}) } else musica(); if (FB) { try { await fb('fin', 'PUT', null); await fb('start', 'PUT', T.start) } catch (e) { aviso('Sin conexión con Firebase: la cuenta atrás sigue, pero los móviles no podrán registrarse hasta que vuelva internet.') } } else LS.set('fin', {}) }
    else { T.t0 = Date.now(); T.run = true; musica() } salvar(); estado() };
  $('#bp').onclick = () => { T.ms = elapsed(); T.run = false; music && music.pause(); salvar(); estado() };
  $('#bf').onclick = () => { if (!confirm('¿Finalizar la investigación y mostrar resultados?')) return; T.ms = elapsed(); T.run = false; T.fin = true; music && music.pause(); salvar(); estado(); final() };
  function final() { const f = shown.map((id, i) => { const a = D.agentes.find(x => x.id === id); return `<div class="fila"><em>${i + 1}º</em>${a.nombre}<span>Consigna ${C.consigna === 'PUESTO' ? i + 1 : a.capsula}</span></div>` }).join('');
    $('#anuncio').innerHTML = `<div class="fin"><h1>CASO CERRADO</h1><div>${f}</div><p>${D.desenlace}</p><button id="cf">Cerrar</button></div>`; $('#anuncio').classList.add('on'); $('#cf').onclick = () => $('#anuncio').classList.remove('on') }
  $('#br').onclick = () => { const hecho = new Set([...shown, ...queue, ...Object.keys(st.fin || {})]);
    $('#modal').innerHTML = `<div class="caja"><h2>¿A quién registro?</h2><div class="elige">${D.agentes.map(a => `<button data-id="${a.id}" ${hecho.has(a.id) ? 'disabled' : ''}>${a.nombre}</button>`).join('')}</div><button class="sec" id="mc">Cancelar</button></div>`; $('#modal').classList.add('on');
    $('#mc').onclick = () => $('#modal').classList.remove('on'); $('#modal').querySelectorAll('[data-id]').forEach(b => b.onclick = async () => { const id = b.dataset.id; $('#modal').classList.remove('on');
      const ok = await registrar(id);
      if (!ok) { st.fin = st.fin || {}; st.fin[id] = { t: Date.now() }; sync(); aviso('No se pudo guardar en Firebase (sin conexión o sin permisos). Se anuncia igualmente y se reintenta solo.') } }) };
  function aviso(txt) { let e = $('#aviso'); if (!e) { e = document.createElement('div'); e.id = 'aviso'; document.body.append(e) } e.textContent = txt; e.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => e.classList.remove('on'), 8000) }
  document.addEventListener('click', () => { if (T.run && !music) musica() }, { once: true });
  estado(); reloj(); pintar(); if (T.fin) final();
}
if (P.has('tv')) tele(); else { const qa = P.get('a');
  if (P.has('dev') && D.agentes.some(x => x.id === qa)) { /* MODO PRUEBAS (lo usa probar.html): entra sin código y deja resueltas las salas anteriores */
    Object.assign(S, { u: qa, lib: {}, done: false, bad: {}, lock: 0, pin: P.get('pin') || '', bs: 'login', v: P.get('v') || (P.has('pin') || P.has('fin') ? 'acusar' : 'exp') });
    for (let i = 1; i <= (P.has('fin') || P.has('pin') ? 4 : (+P.get('s') || 1) - 1); i++) S.lib[i] = '0000'; BANCO.cred = null; guardar() }
  if (qa && D.agentes.some(a => a.id === qa) && qa !== S.u) { S.sel = qa; S.v = 'login' } else if (S.u && P.get('s')) { S.v = 'sala'; S.n = +P.get('s') }
  draw(); if (S.pin && S.u) BANCO.load(S.u, S.pin).then(draw) }
