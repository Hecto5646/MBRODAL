'use strict';
/* FASE FINAL: RESCATE POR TRANSFERENCIA. Se carga después de data.js y antes de script.js.
   Aquí se cambian el IBAN, el importe y el titular de los secuestradores (RES) y los textos de la historia.
   Las credenciales de cada agente NO están escritas en ningún sitio: se calculan a partir de su código final. */
DATA.historia = `Esta Nochebuena, justo cuando se servía la cena, Don Polvorón Almendra, el mejor confitero del Polo Norte, ha desaparecido de casa de los abuelos: ¡lo han secuestrado! Hay cinco sospechosos y la policía de Papá Noel no llegará hasta dentro de ${DATA.config.minutos} minutos. Descubrid el ARMA, el LUGAR, la HORA y al CULPABLE. Después habrá que pagar el rescate. El primero en liberar a Don Polvorón será proclamado Mejor Detective de la Agencia – El Rodal.`;
DATA.desenlace = `El Mayordomo Jengibre confiesa: 'Lo hice por celos… ¡nadie me invitó a la boda de oro de Cati y Paco!' Don Polvorón ha sido liberado sano y salvo (y con la despensa llena de turrón). Caso cerrado. Y hoy celebramos 50 años de casados: ¡felicidades, Cati y Paco!`;

const BANCO = (() => {
  const RES = { bban: '99900451374471882035', titular: 'Mayordomo Jengibre', importe: 200 };
  const mod97 = s => { let r = 0; for (const ch of s) r = (r * 10 + +ch) % 97; return r };
  const iban = b => 'ES' + String(98 - mod97(b + '142800')).padStart(2, '0') + b;
  RES.iban = iban(RES.bban);
  const fmt = i => i.replace(/(.{4})/g, '$1 ').trim();
  const eur = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2 }) + ' €';
  const dig = (h, n, o) => [...h.slice(o)].map(c => parseInt(c, 16) % 10).join('').slice(0, n);
  const lock = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#e9cb8f" stroke-width="2" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="3" fill="#e9cb8f22"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
  const shell = inner => `<section class="bk"><div class="bk-top">${lock}<div><b>Banco Polo Norte</b><small>Banca online · Conexión cifrada</small></div><span class="bk-ssl">SSL 256</span></div><div class="bk-body">${inner}</div><p class="bk-pie">Banco Polo Norte S.A. · Entidad 9990 · Tus ahorros, tan seguros como el trineo de Papá Noel</p></section>`;
  const B = {
    cred: null,
    async load(u, pin) {
      const h = await sha(`BANK-${u}-${pin}`);
      B.cred = { c: dig(h, 8, 0), k: dig(h, 4, 8), iban: iban('99900100' + dig(h, 2, 12) + dig(h, 10, 14)), saldo: 1000 + parseInt(h.slice(30, 34), 16) % 900, nombre: D.agentes.find(a => a.id === u).nombre };
    },
    acusar() {
      const c = B.cred;
      if (S.done) return `<div class="glass hero"><h2>¡Don Polvorón está a salvo!</h2><p class="enun">${D.desenlace}</p><p>Ve a la tele: tu llegada ya está registrada.</p></div>`;
      if (S.pin) return !c ? '<div class="glass"><p>Cargando…</p></div>' : `<span class="sello">URGENTE</span><h2>¡Han secuestrado a Don Polvorón!</h2>
        <div class="glass nota"><p class="enun">«Tenemos a Don Polvorón. Si queréis volver a verlo con vida, pagad ${eur(RES.importe)} a la cuenta de abajo. Nada de policía. Y no preguntéis quiénes somos.»</p><p class="peq">— Los Secuestradores</p></div>
        <div class="glass"><p class="peq">Cuenta de los secuestradores</p><p class="iban">${fmt(RES.iban)}</p><p>Rescate exigido: <b class="rojo">${eur(RES.importe)}</b></p></div>
        <div class="glass"><h3>Tus credenciales del banco</h3><div class="ficha"><span class="peq">Nº de cliente</span><b class="cr">${c.c}</b></div><div class="ficha"><span class="peq">Clave de acceso</span><b class="cr">${c.k}</b></div>
        <p class="enun">Apunta en tu medio folio el IBAN y tus credenciales. Las tuyas son solo tuyas: las de tus compañeros son distintas.</p></div>
        <button id="ir" style="width:100%">Acceder a la web del banco</button>`;
      return D.salas.every(s => S.lib[s.n]) ? `<section class="hero"><h2>Acusación formal</h2><p class="peq">Introduce los ${D.salas.length * 4} dígitos</p><div id="kp"></div></section>` : '<div class="glass"><h2>Acusación</h2><p>Todavía te faltan códigos por conseguir.</p></div>';
    },
    vista() {
      const c = B.cred; if (!c) return '<div class="glass"><p>Cargando…</p></div>';
      if (S.done) return shell(`<p class="ok-ico">✓</p><h2>Transferencia realizada</h2><p class="enun">${eur(RES.importe)} enviados a <b>${RES.titular}</b>.</p><p class="enun">${D.desenlace}</p><p>Ve a la tele: tu llegada ya está registrada.</p>`);
      const bs = S.bs || 'login';
      if (bs === 'login') return shell(`<h3>Acceso a clientes</h3><label>Nº de cliente<input id="bu" inputmode="numeric" autocomplete="off" maxlength="12"></label>
        <label>Clave de acceso<input id="bp" type="password" inputmode="numeric" autocomplete="off" maxlength="4"></label><button type="button" class="sec" id="b-ojo">Mostrar / ocultar clave</button>
        <p class="err" id="be"></p><button id="b-ent" style="width:100%">Entrar</button>`);
      if (bs === 'home') return shell(`<p class="peq">Sesión iniciada</p><h2>Hola, ${c.nombre}</h2><div class="cta"><p class="peq">Cuenta Navidad</p><p class="iban">${fmt(c.iban)}</p><p class="saldo">${eur(c.saldo)}</p></div>
        <div class="mov"><div><span>Compra · Mazapanes Hnos.</span><b>−12,40 €</b></div><div><span>Bizum · Reyes Magos</span><b>+30,00 €</b></div><div><span>Recibo · Lotería de Navidad</span><b>−20,00 €</b></div></div>
        <button id="b-tr" style="width:100%">Hacer transferencia</button><button class="sec" id="b-sal" style="width:100%;margin-top:8px">Salir</button>`);
      if (bs === 'transfer') return shell(`<h3>Nueva transferencia</h3><p class="peq">Cuenta de origen</p><p class="iban chico">${fmt(c.iban)}</p>
        <label>IBAN de destino<input id="ti" autocapitalize="characters" autocomplete="off"></label><label>Importe (€)<input id="tm" inputmode="decimal" autocomplete="off"></label>
        <label>Concepto<input value="Rescate de Don Polvorón" readonly></label><p class="err" id="be"></p><button id="b-cont" style="width:100%">Continuar</button><button class="sec" id="b-vol" style="width:100%;margin-top:8px">Volver</button>`);
      return shell(`<h3>Confirma la operación</h3><div class="mov"><div><span>Origen</span><b>${fmt(c.iban)}</b></div><div><span>Destino</span><b>${fmt(RES.iban)}</b></div><div><span>Beneficiario</span><b>${RES.titular}</b></div><div><span>Importe</span><b>${eur(RES.importe)}</b></div><div><span>Saldo tras operar</span><b>${eur(c.saldo - RES.importe)}</b></div></div>
        <p class="enun">Titular verificado por el banco. Esta operación no se puede deshacer.</p><button id="b-ok" style="width:100%">Firmar y enviar</button><button class="sec" id="b-no" style="width:100%;margin-top:8px">Cancelar</button>`);
    },
    bind() {
      const on = (id, f) => { const x = $(id); if (x) x.onclick = f }, e = m => { $('#be').textContent = m }, c = B.cred;
      on('#ir', () => { S.bs = 'login'; go('banco') });
      if (S.v !== 'banco' || S.done || !c) return;
      on('#b-ojo', () => { const p = $('#bp'); p.type = p.type === 'password' ? 'text' : 'password' });
      on('#b-ent', () => { if ($('#bu').value.replace(/\s/g, '') === c.c && $('#bp').value.trim() === c.k) { S.bs = 'home'; draw() } else e('Credenciales incorrectas. Revisa tu medio folio.') });
      on('#b-tr', () => { S.bs = 'transfer'; draw() }); on('#b-sal', () => { S.bs = 'login'; draw() }); on('#b-vol', () => { S.bs = 'home'; draw() }); on('#b-no', () => { S.bs = 'home'; draw() });
      on('#b-cont', () => { const i = $('#ti').value.replace(/\s/g, '').toUpperCase(), m = parseFloat($('#tm').value.replace(',', '.'));
        if (i !== RES.iban) return e('IBAN de destino no válido. Revisa el número de cuenta de los secuestradores.');
        if (m !== RES.importe) return e(`Importe incorrecto: el rescate exigido es de ${eur(RES.importe)}.`);
        S.bs = 'confirm'; draw() });
      on('#b-ok', async () => { S.done = true; guardar(); await registrar(S.u); draw() });
    }
  };
  B.RES = RES; B.fmt = fmt; B.eur = eur;
  return B;
})();
