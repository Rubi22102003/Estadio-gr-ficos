// El partido por internet, sin pantalla ni red: copiar, encoger, girar y volver a jugar el estado del motor. Lo usan el servidor y los dos móviles
const RED = (() => {
  const F9 = typeof FUT !== 'undefined' ? FUT : require('./partido-sim.js'), {PI, atan2, sin, cos, max, min, round} = Math;
  const clona = o => {
    if (o === null || typeof o !== 'object') return o;
    if (Array.isArray(o)) { const n = o.length, r = new Array(n); for (let i = 0; i < n; i++) r[i] = clona(o[i]); return r }
    const r = {}; for (const k in o) r[k] = clona(o[k]); return r
  };
  // ---------- encoger: diezmilésimas, y fuera lo que los dos lados ya saben (la ficha de cada personaje)
  const FIJO = {at: 1, rol: 1, pj: 1, e: 1, i: 1}, FIJH = {id: 1, n: 1, re: 1, pre: 1, dur: 1, tipo: 1, col: 1, d: 1};
  const red = v => typeof v === 'number' ? (Number.isFinite(v) ? round(v * 1e4) / 1e4 || 0 : 0) : v === undefined ? '~' : v === null || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(red) : Object.fromEntries(Object.keys(v).map(k => [k, red(v[k])]));
  const abre = v => v === '~' ? undefined : v === null || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(abre) : Object.fromEntries(Object.keys(v).map(k => [k, abre(v[k])]));
  const empaca = s => {
    const ks = []; for (const p of s.p) for (const k in p) if (!FIJO[k] && k !== 'H' && !ks.includes(k)) ks.push(k);
    const {p: _, ev: __, ...o} = s;
    return {o: red(o), k: ks, p: s.p.map(p => ks.map(k => k in p ? red(p[k]) : '~')), h: s.p.map(p => { const r = {}; for (const k in p.H) if (!FIJH[k]) r[k] = red(p.H[k]); return r })}
  };
  // b: un partido recién creado con los mismos equipos, de donde sale lo fijo
  const saca = (d, b) => {
    const s = abre(d.o); s.ev = [];
    s.p = d.p.map((l, i) => { const q = b.p[i], r = {i: q.i, e: q.e, rol: q.rol, pj: q.pj, at: q.at, H: {}}; for (const k in q.H) if (FIJH[k]) r.H[k] = q.H[k]; Object.assign(r.H, abre(d.h[i])); d.k.forEach((k, j) => { const v = l[j]; if (v !== '~') r[k] = abre(v) }); return r });
    return s
  };
  // ---------- girar: cada uno se ve abajo y atacando hacia arriba. El de arriba recibe el campo dado la vuelta
  const g9 = i => i >= 0 ? (i + 5) % 10 : i, NEG = {x: 1, z: 1, vx: 1, vz: 1, gx: 1, gz: 1, dx: 1, dz: 1, wx: 1, wz: 1, ty: 0}, gira = (o, r = {...o}) => { for (const k in NEG) if (NEG[k] && typeof r[k] === 'number') r[k] = -r[k]; return r };
  const espejo = s => {
    const v = {...s, ev: []}, a2 = l => l && [l[1], l[0]];
    v.b = gira(s.b); v.g = a2(s.g); v.ins = a2(s.ins); v.st = a2(s.st); v.tac = a2(s.tac); v.dif = a2(s.dif); v.lee = a2(s.lee); v.hab = a2(s.hab);
    v.saca = 1 - s.saca; v.due = g9(s.due); v.ult = g9(s.ult); v.pen = g9(s.pen);
    v.man = [s.man[1], s.man[0]].map(m => m && {...gira(m), i: g9(m.i), an: g9(m.an)});
    v.p = s.p.map((_, i) => { const p = s.p[g9(i)], r = gira(p); r.i = i; r.e = 1 - p.e; r.a = p.a + PI; r.H = p.H && gira(p.H); r.st = p.st; return r });
    v.muros = s.muros.map(m => ({...gira(m), a: (m.a || 0) + PI, i: g9(m.i)})); v.zonas = s.zonas.map(z => gira(z)); v.copia = s.copia && {...gira(s.copia), i: g9(s.copia.i)};
    return v
  };
  const ESPI = {mando: [1], pica: [1, 2], amago: [1], carga: [1], rompe: [1], poder: [1], muro: [1], regate: [1], entrada: [1], tiro: [1], pase: [1, 2], choque: [1, 2], suelto: [1, 2], toque: [1], robo: [1, 2], pecho: [1], corte: [1, 2], malcontrol: [1], control: [1], aparta: [1], bloqueo: [1], vuela: [1], atrapa: [1], parada: [1]};
  const espejoE = e => { const r = [...e], k = e[0]; if (k === 'gol') { r[1] = 1 - e[1]; r[2] = g9(e[2]); r[4] = g9(e[4]) } else if (k === 'cae') { r[1] = -e[1]; r[2] = -e[2] } else if (ESPI[k]) ESPI[k].forEach(j => r[j] = g9(e[j])); return r };
  const espejoO = o => { const r = {...o}; for (const k of ['x', 'z', 'hx', 'hz', 'dx']) if (typeof r[k] === 'number') r[k] = -r[k] || 0; for (const k of ['a', 'j']) if (r[k] >= 0) r[k] = g9(r[k]); return r };
  // ---------- lo que se puede pedir. Del móvil solo llegan intenciones; cualquier otra cosa se tira
  const n2 = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? round(max(a, min(b, v)) * 100) / 100 || 0 : 0 }, hay = v => v !== undefined && v !== null;
  const limpia = (o, e) => {
    if (!o || typeof o !== 'object') return null;
    const t = o.t, j = v => Number.isInteger(v) && v >= e * 5 && v < e * 5 + 5;
    if (t === 'mando') { let x = n2(o.x, -1, 1), z = n2(o.z, -1, 1); return {t, x, z} }
    if (t === 'pasa') { const r = {t}; if (o.alto) r.alto = true; if (hay(o.a)) { if (!j(o.a)) return null; r.a = o.a } else if (hay(o.hx) || hay(o.hz)) { let x = Number(o.hx) || 0, z = Number(o.hz) || 0, d = Math.hypot(x, z); if (!(d > 0 && d < 1e5)) return null; r.hx = n2(x / d, -1, 1); r.hz = n2(z / d, -1, 1) } return r }
    if (t === 'chuta') return {t, fu: n2(o.fu, 0, 1.35), dx: n2(o.dx, -1, 1), dy: n2(o.dy, -1, 1)};
    if (t === 'amago') return {t};
    if (t === 'especial') return {t, x: n2(o.x, -1, 1), z: n2(o.z, -1, 1)};
    if (t === 'regate') { let x = Number(o.x) || 0, z = Number(o.z) || 0, d = Math.hypot(x, z) || 1; return {t, x: n2(x / d, -1, 1), z: n2(z / d, -1, 1)} }
    if (t === 'entrada') { if (!hay(o.x)) return {t}; let x = Number(o.x) || 0, z = Number(o.z) || 0, d = Math.hypot(x, z) || 1; return {t, x: n2(x / d, -1, 1), z: n2(z / d, -1, 1)} }
    if (t === 'presiona') return {t, on: o.on ? 1 : 0};
    if (t === 'orden') return {t, v: max(-1, min(1, round(Number(o.v) || 0)))};
    if (t === 'cambia') { if (!hay(o.j)) return {t}; return j(o.j) ? {t, j: o.j} : null }
    return null
  };
  // órdenes del servidor: que los compañeros se lleven solos mientras alguien no está, y que vuelva a mandar
  const aplica = (s, e, o) => {
    if (o.t === '_ia') { const m = s.man[e]; if (o.on && m) { s.p[m.i].hum = 0; s.p[m.i].pre = 0; s.man[e] = null } else if (!o.on && !m) { const i = e * 5 + 4; s.man[e] = {i, x: 0, z: 0, m: 0, q: 0, t: s.t, pre: 0}; s.p[i].hum = 1; s.p[i].meta = null } return true }
    return F9.orden(s, e, o)
  };
  // mismo nivel para los dos: cuentan el equipo que llevas y cómo juegas, no lo que tengas subido
  const monta = c => F9.crea({semilla: c.sem, hum: [0, 1], pj: [...c.eq[0], ...c.eq[1]], tac: c.tac, dif: [.72, .72], hab: [.75, .75], lee: [.6, .6], reloj: c.reloj || 180, cel: 5.4});
  const TC9 = {pre: 3, ata: 4, anc: 3}, tactica = t => Object.fromEntries(Object.keys(TC9).map(k => [k, Number.isInteger(t && t[k]) && t[k] >= 0 && t[k] < TC9[k] ? t[k] : 1]));
  return {clona, empaca, saca, espejo, espejoE, espejoO, limpia, aplica, monta, tactica, g9, VER: 1}
})();
if (typeof module !== 'undefined') module.exports = RED;
