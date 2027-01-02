# fase 5: partidos por internet. Base src_copia_antes_fase5
import re,shutil
R='/home/claude/real/';B=R+'src_copia_antes_fase5/';D=R+'src/'
def abre(n):
    global s,nom
    nom=n;s=open(B+n).read()
def guarda():open(D+nom,'w').write(s)
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(nom,s.count(a),a[:130]);s=s.replace(a,b)
shutil.copy(R+'edit/red-sim.js',D+'red-sim.js')
abre('partido-sim.js')
i=s.index("  const rng = a => () => {");j=s.index("  };\n",i)+5
s=s[:i]+"""  // el azar vive dentro del partido: así se puede copiar, mandar y repetir igual
  const AZ = s => {
    const a = (s.sem = (s.sem + 0x6d2b79f5) | 0);
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
"""+s[j:]
r("R: rng(o.semilla || 1),","sem: o.semilla || 1,\n      cel: o.cel || 0, // lo que dura la celebración cuando se juega por internet")
s=s.replace("s.R()","AZ(s)")
r("      s.et = 3;\n      s.g9","      s.et = s.cel || 3;\n      s.g9")
guarda()
abre('progreso.js')
r("const partido = (x, res, rival) => {","const partido = (x, res, rival, gente, d0) => {")
r("      d = res > 0 ? COP.gana + aj : res < 0 ? -COP.pierde + aj : COP.empate;","      d = d0 != null ? d0 : res > 0 ? COP.gana + aj : res < 0 ? -COP.pierde + aj : COP.empate;")
r("if (res > 0 && cop > COP.topeBots)","if (!gente && res > 0 && cop > COP.topeBots)")
r("return { cop, cmx, ar, esc, d: cop - x.cop,","return { cop, cmx, ar, esc, d0: d, d: cop - x.cop,")
guarda()
shutil.copy(R+'edit/red-cli.js',D+'red-cli.js')
abre('partido-sim.js') if False else None
s=open(D+'partido-sim.js').read();nom='partido-sim.js'
r("t: h.dur, i: p.i, e: p.e});","t: h.dur, i: p.i, e: p.e, k: (s.nk = (s.nk || 0) + 1)});")
r("t: h.dur, e: p.e, i: p.i});","t: h.dur, e: p.e, i: p.i, k: (s.nk = (s.nk || 0) + 1)});")
guarda()
abre('futbol.js')
r("const s = FUT.crea({semilla:","const s = o.red ? mira5(o.red.D.S, o.red) : FUT.crea({semilla:")
r("if (o.yoI && o.yoI !== 4)","if (!o.red && o.yoI && o.yoI !== 4)")
r("""      get yo() {
        return s.man[0].i;
      },""","""      red: o.red || null,
      y8: 4,
      get yo() {
        const m = this.s.man[0];
        return m ? (this.y8 = m.i) : this.y8;
      },""")
r("    const r = FUT.orden(P.s, 0, o);","    const r = P.red ? P.red.orden(o) : FUT.orden(P.s, 0, o);")
r("      FUT.orden(P.s, 0, {t: 'presiona', on: 1});","      ordS({t: 'presiona', on: 1});")
r("      FUT.orden(P.s, 0, {t: 'presiona', on: 0});","      ordS({t: 'presiona', on: 0});")
r("      FUT.orden(P.s, 0, {t: 'orden',","      ordS({t: 'orden',")
r("  const ord = o => {","""  // ---------- por internet: lo que se ve es el partido del servidor adelantado unas décimas, girado si te toca arriba
  const mira5 = (S0, red) => {
      const e = red.d.g.e,
        cg = red.D.C.g,
        v = e ? RED.espejo(S0) : {...S0, ev: []};
      v.g = e ? [cg[1], cg[0]] : cg;
      return v;
    },
    ceros = () => ({p: Array.from({length: 10}, () => [0, 0, 0]), b: [0, 0, 0]}),
    capR = s => {
      const f = cap(s),
        d = P.des;
      f.p.forEach((q, i) => ((q[0] += d.p[i][0]), (q[1] += d.p[i][1]), (q[2] += d.p[i][2])));
      for (let i = 0; i < 3; i++) f.b[i] += d.b[i];
      return f;
    },
    pasoR = S0 => {
      if (!P || !P.red) return;
      const d = P.des;
      for (const q of d.p) for (let i = 0; i < 3; i++) q[i] *= 0.87;
      for (let i = 0; i < 3; i++) d.b[i] *= 0.82;
      P.s = mira5(S0, P.red);
      F0 = F1 || capR(P.s);
      F1 = capR(P.s);
      if (!P.rep) {
        P.hi.push(F1);
        if (P.hi.length > 300) P.hi.shift();
      }
    },
    // el servidor ha corregido algo: lo dibujado no salta, se va a su sitio en un suspiro
    saltoR = (_, S0) => {
      if (!P || !P.red) return;
      P.s = mira5(S0, P.red);
      if (!F1 || !_) {
        P.des = ceros();
        F0 = F1 = cap(P.s);
        return;
      }
      const f = cap(P.s),
        d = P.des;
      f.p.forEach((q, i) => {
        const a = F1.p[i],
          x = a[0] - q[0],
          z = a[1] - q[1],
          le = Math.hypot(x, z) > 7;
        d.p[i] = le ? [0, 0, 0] : [x, z, wrap(a[2] - q[2])];
      });
      const x = [0, 1, 2].map(i => F1.b[i] - f.b[i]);
      d.b = Math.hypot(...x) > 9 ? [0, 0, 0] : x;
      F1 = capR(P.s);
    },
    oyeR = e => {
      if (P && P.red && !P.fin) oye(e);
    },
    frase = t => {
      if (!P) return;
      const d = document.createElement('div');
      d.className = 'fs9';
      d.textContent = t;
      el.append(d);
      setTimeout(() => d.remove(), 2400);
    },
    ordS = o => (P.red ? P.red.orden(o) : FUT.orden(P.s, 0, o));
  const ord = o => {""")
r("""${P.o.tuts ? '' : P.o.lab ?""","""${P.red ? `<button class="ch9" data-r="menu" aria-label="Frases">${I('gente')}</button><div class="ms9" hidden>${P.red.fr.map((x, i) => `<button data-r="${i}">${x}</button>`).join('')}<button data-r="mudo">No ver las suyas</button></div><div class="cx9"><i></i><i></i><i></i><span></span></div><div class="av9"></div>` : ''}${P.o.tuts ? '' : P.o.lab ?""")
r("if (e.target.closest('[data-f],[data-l]')) return;","if (e.target.closest('[data-f],[data-l],[data-r],.ms9')) return;")
r("    const l9 = e.target.closest('[data-l]');","""    const r9 = e.target.closest('[data-r]');
    if (r9 && P && P.red) {
      const k = r9.dataset.r,
        m = Q('.ms9');
      if (k === 'menu') m.hidden = !m.hidden;
      else {
        m.hidden = true;
        if (k === 'mudo') r9.textContent = P.red.mudo() ? 'Volver a ver las suyas' : 'No ver las suyas';
        else {
          P.red.frase(+k);
          di9(P.red.fr[k]);
        }
      }
      return;
    }
    const l9 = e.target.closest('[data-l]');""")
r("      if (P.sal) {\n        const o = P.o;","      if (P.sal && P.red) {\n        P.red.sal();\n        di('Saliendo');\n        return;\n      }\n      if (P.sal) {\n        const o = P.o;")
# muros y zonas: por número, que por internet el objeto cambia en cada foto
r("const vm = new Set(s.muros);","const vm = new Set(s.muros.map(m => m.k));")
r("if (!muros.has(m)) {","if (!muros.has(m.k)) {")
r("muros.set(m, q);","muros.set(m.k, q);")
r("const vz9 = new Set(s.zonas);","const vz9 = new Set(s.zonas.map(m => m.k));")
r("if (!zon.has(z)) {","if (!zon.has(z.k)) {")
r("zon.set(z, m);","zon.set(z.k, m);")
r("      const l = P.hi.slice(-250);","      const l = P.red ? P.hi.slice(-235, -75) : P.hi.slice(-250);")
r("      P.s.et = Math.min(P.s.et, 0.02);\n      camara(0, 1);","      if (!P.red) P.s.et = Math.min(P.s.et, 0.02);\n      camara(0, 1);")
r("      r.i += dt * 60 * 0.5;","      if (P.red) {\n        P.red.D.tic(dt);\n        if (!P || !P.rep) return;\n        if (P.s.est !== 'gol') {\n          finRep();\n          return;\n        }\n      }\n      r.i += dt * 60 * (P.red ? 0.72 : 0.5);")
r("      P.acu = P.pau ? 0 : Math.min(P.acu + dt * P.ts, 0.1);","      let fr = 0;\n      if (P.red) {\n        P.ts = 1;\n        if (P.red.D.va) {\n          manda9();\n          fr = P.red.D.tic(dt) || 0;\n          if (!P) return;\n        }\n      }\n      P.acu = P.red || P.pau ? 0 : Math.min(P.acu + dt * P.ts, 0.1);")
r("      if (F1) pinta(F1, F0, P.acu / DT, dt * P.ts, t);","      if (F1) pinta(F1, F0, P.red ? cl(fr) : P.acu / DT, dt * P.ts, t);")
r("if (P.gol.t > 1.5 && s.est === 'gol') empRep();","if ((P.red ? P.s.et < 3.9 : P.gol.t > 1.5) && P.s.est === 'gol' && !(P.red && P.s.fin9)) empRep();")
r("    const q = Math.ceil(s.reloj);","    if (P.red && (P.nv = (P.nv || 0) - dt) <= 0) {\n      P.nv = 0.4;\n      const a = P.red.est,\n        ms = P.red.ms(),\n        n = a ? 0 : ms < 90 ? 3 : ms < 190 ? 2 : 1,\n        x = Q('.cx9');\n      x.dataset.n = n;\n      x.lastChild.textContent = ms > 189 ? ms + ' ms' : '';\n      Q('.av9').textContent = a || (ms > 260 ? 'Conexión lenta' : '');\n    }\n    const q = Math.ceil(P.s.reloj);")
r("    const p = P;\n    grita('Final');","    const p = P;\n    grita('Final');\n    if (P.red) {\n      P.red.alFin();\n      return;\n    }")
r("    P = {\n      s, o,","    P = {\n      des: ceros(),\n      s, o,")
r("v = !P.rep && !P.fin,","v = !P.rep && !P.fin && !!s.man[0],")
r("  return {\n    esconde: v => {","  return {\n    pasoR,\n    saltoR,\n    oyeR,\n    frase,\n    esconde: v => {")
r("di(P.o.amis ? 'Toca otra vez para salir'","di(P.red ? (P.o.amis ? 'Toca otra vez para dejarlo' : 'Toca otra vez. Si te vas, pierdes el partido') : P.o.amis ? 'Toca otra vez para salir'")
r("@media(min-width:900px){#fu .co{top:70px}}`","@media(min-width:900px){#fu .co{top:70px}}#fu .ch9{position:absolute;left:10px;top:calc(max(8px,env(safe-area-inset-top)) + 58px);width:46px;height:46px;border:0;border-radius:13px;background:#141a26c9;color:#fff8ea;display:grid;place-items:center}#fu .ch9 svg{width:25px;height:25px}#fu .ms9{position:absolute;z-index:4;left:10px;top:calc(max(8px,env(safe-area-inset-top)) + 140px);display:grid;gap:6px;background:#141a26f2;border-radius:15px;padding:9px;width:200px}#fu .ms9[hidden]{display:none}#fu .ms9 button{min-height:44px;border:0;border-radius:11px;background:#2c5fc4;color:#fff;font-weight:700;font-size:18px}#fu .ms9 button:last-child{background:none;color:#c3d8fb;font-size:16px}#fu .cx9{position:absolute;left:14px;top:calc(max(8px,env(safe-area-inset-top)) + 112px);display:flex;align-items:end;gap:3px;height:22px;pointer-events:none}#fu .cx9 i{width:5px;height:8px;border-radius:2px;background:#fff5}#fu .cx9 i:nth-child(2){height:14px}#fu .cx9 i:nth-child(3){height:20px}#fu .cx9[data-n='3'] i,#fu .cx9[data-n='2'] i:nth-child(-n+2){background:#8fe02a}#fu .cx9[data-n='1'] i:first-child{background:#ff7a3c}#fu .cx9 span{font-size:13px;text-shadow:0 1px 3px #000}#fu .av9{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 112px);transform:translateX(-50%);background:#c8372a;border-radius:11px;padding:5px 13px;font-size:16px;white-space:nowrap;pointer-events:none}#fu .av9:empty{display:none}#fu .fs9{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 148px);transform:translateX(-50%);background:#fff6e6;color:#1b2433;border-radius:15px;padding:8px 16px;font:800 23px 'Barlow Condensed',sans-serif;pointer-events:none;white-space:nowrap}#fu.rep .cx9,#fu.rep .ch9,#fu.rep .ms9,#fu.rep .av9{display:none}`")
guarda()
abre('arenas.js')
ui=open(R+'edit/duelo-ui.js').read()
r("let labM = 0, labP = 0;",ui+"let labM = 0, labP = 0;")
r("P9 = PROG.partido(c, g ? 1 : em ? 0 : -1, PROG.fuerzaBot(o.arena)); Object.assign(c, { cop: P9.cop, cmx: P9.cmx, ar: P9.ar, esc: P9.esc, mr: P9.mr });","P9 = o.onl ? PROG.partido(c, g ? 1 : em ? 0 : -1, 0, 1, o.onl.d0) : PROG.partido(c, g ? 1 : em ? 0 : -1, PROG.fuerzaBot(o.arena)); Object.assign(c, { cop: P9.cop, cmx: P9.cmx, ar: P9.ar, esc: P9.esc, mr: o.onl ? c.mr : P9.mr });")
r("c.sea.v = (c.sea.v || 0) + 1; manda9(o.tk, { a, b }) }","c.sea.v = (c.sea.v || 0) + 1; if (!o.onl) manda9(o.tk, { a, b }) }")
r("${o.nov ? 'Tu primer partido' : 'Amistoso: no cuenta para las copas'}</p>`}","${o.nov ? 'Tu primer partido' : o.txA || 'Amistoso: no cuenta para las copas'}</p>`}${o.txB ? `<div class=\"av3\">${o.txB}</div>` : ''}")
r("'<button class=\"gr\" data-a=\"otroF\">Otro partido</button><button class=\"g2\" data-a=\"equiF\">Cambiar equipo</button><button class=\"g2\" data-a=\"fcasa\">Volver a la arena</button>'","o.onl ? '<button class=\"gr\" data-a=\"revD\">Revancha</button><button class=\"g2\" data-a=\"buscaR\">Buscar otro rival</button><button class=\"g2\" data-a=\"finR\">Volver a la arena</button>' : '<button class=\"gr\" data-a=\"otroF\">Otro partido</button><button class=\"g2\" data-a=\"equiF\">Cambiar equipo</button><button class=\"g2\" data-a=\"fcasa\">Volver a la arena</button>'")
r("pan.finP = h; pan.verD = () => { det = 1 - det; h() }; pan.scrollTop = st; if (pri)","pan.finP = h; pan.verD = () => { det = 1 - det; h() }; pan.scrollTop = st; if (o.onl && DU) botR(DU); if (pri)")
r("jugar: () => contraEq(),","jugar: () => pBusca(), botsD: () => { sueltaD(); contraEq() }, buscaR: () => { if (DU) mandaW(DU, ['adios']); FUTB.fuera(); casa(); pBusca() }, finR: () => { if (DU) mandaW(DU, ['adios']); sueltaD(); FUTB.fuera(); casa() }, revD: () => { if (!DU) return; const r9 = DU.rev; mandaW(DU, ['rev']); if (r9 !== 1) { DU.rev = 0; botR(DU) } }, cancD: () => { sueltaD(); quitaP() }, invD: () => pBusca(COD9(), 1), mandaD: mandaE, eqD: () => { sueltaD(); pEq5() }, amiD: () => pAmi(), dueD: () => pDue(), aceD: () => { const r9 = avD && avD.ret[0]; avD = null; r9 && pBusca(r9.cod) }, pideA: () => { const i = document.getElementById('am9'); i && i.value.trim() && amiga('pide', i.value.trim()) }, intA: async () => { if (!amD) return; amD.pv = amD.pv ? 0 : 1; pAmi.h(); try { await api9('/intimidad', { v: amD.pv }) } catch (e) { } }, pideR: () => detD && amiga('pide', detD.pid), bloqR: () => detD && amiga('bloquea', detD.pid), denR: () => { const x = detD; if (!x) return; panel(cab('Denunciar', ES(x.riv)) + `<p>Lo miramos nosotros. La otra persona no se entera.</p>${[['trampa', 'Hace trampas'], ['molesta', 'Se va o molesta a propósito'], ['nombre', 'Su nombre es ofensivo']].map(q => `<button class=\"g2\" data-de=\"${q[0]}\">${q[1]}</button>`).join('')}<button class=\"g2\" data-a=\"dueD\">Volver</button>`, 'duelo1') },")
r("""${I('arena')}<b>Marco</b></button></div>${op}""","""${I('arena')}<b>Marco</b></button></div><div class="d2 d3"><button data-a="dueD" style="--k:#ff9d7a">${I('bal')}<b>Contra gente</b></button><button data-a="amiD" style="--k:#8fe0b8">${I('gente')}<b>Amigos</b></button></div>${op}""")
r("mvp.st.ro + mvp.st.co + ' robos'","(q => q + (q === 1 ? ' robo' : ' robos'))(mvp.st.ro + mvp.st.co)")
r("const ds = b.dataset; if (ds.pg)","const ds = b.dataset; if (ds.du) { pDu1(ds.du); return } if (ds.am) { const [q, p9] = ds.am.split(':'); amiga(q, p9); return } if (ds.de) { api9('/denuncia', { id: detD.id, m: ds.de }).then(() => K.toast('Recibido. Gracias')).catch(() => K.toast('No se ha podido mandar')); pDue(); return } if (ds.pg)")
r("premios: 'arena' };","premios: 'arena', busca9: 'arena', duelos: 'perfil', duelo1: 'perfil', amigos: 'perfil' };")
r("<small>Contra bots, 3 minutos</small>","<small>Contra gente o contra bots</small>")
r("<div class=\"ba0 b0\">${pr ?","<div class=\"ba0 b0\">${avisD() || (pr ?")
r("${CHA(28)}<b>${pr[1]}</b>${I('fle')}</button>` : ''}<div class=\"tr9\">","${CHA(28)}<b>${pr[1]}</b>${I('fle')}</button>` : '')}<div class=\"tr9\">")
r("panel(cab('Modos') + `<div class=\"mo9\">","panel(cab('Modos') + `<div class=\"mo9\"><button data-a=\"botsD\" style=\"--a:#ff9d2e;--b:#c4550c\"><span><b>Contra bots</b><small>Con copas, hasta Diamante</small></span><em>${im(['robot', 'astro'])}</em></button><button data-a=\"invD\" style=\"--a:#2fb5a0;--b:#136b60\"><span><b>Con un amigo</b><small>Le mandas un enlace</small></span><em>${im(['pana', 'ninja'])}</em></button>")
r("const TT9 = [['cop', 'Copas'],","const TT9 = [['onl', 'Gente'], ['cop', 'Copas'],")
r("cb = ['Tabla', 'Contra bots'];","cb = ['Tabla', tk9 === 'onl' ? 'Solo contra personas' : tk9 === 'cop' || tk9 === 'cmx' ? 'Con bots y personas' : ''];")
r("casa(); if (!c.est) pOb(1);","casa(); if (!c.est) pOb(1);") if False else None
r("dibuja(); if (!c.est) pOb(1); else if","dibuja(); if (entraD()) { } else if (!c.est) pOb(1); else if")
r("hay9 = () => { const y = K.yo(); return !K.demo && !!(y && y.n) }","hay9 = () => { const y = K.yo(); return window.COPAS_URL ? !!window.COPAS_CTA : !K.demo && !!(y && y.n) }")
r("trae9().then(vacia)","ponD(); miraA(); trae9().then(vacia)")
r("document.head.append(css);","css.textContent += `"+open(R+'edit/f5.css').read().replace("\n","")+"`; document.head.append(css);")
guarda()
