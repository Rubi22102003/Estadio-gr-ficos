// El móvil en un partido por internet: guarda lo que el servidor ha confirmado, adelanta lo tuyo para que responda al instante y, si se equivoca, rehace el camino
const DUELO = ({yo, cfg, manda, ahora, paso, salto, suceso}) => {
  const b0 = RED.monta(cfg), CRI = {gol: 1, oro: 1, fin: 1, saque: 1}, MAXA = 20;
  let C = RED.monta(cfg), S = RED.clona(C), n = 0, nS = 0, f = 0, pen = [], q = 0, rtt = .09, off = null, ult = 0, vis = new Map(), va = 0, tp = 0;
  const M = {pre: 0, re: 0, err: 0, errM: 0, des: 0, desM: 0, tar: 0, or: 0}; // para medir
  const ve = (e, t, conf) => {
    const k = e[0]; if (CRI[k] ? !conf : 0) return;
    if (!CRI[k]) { const c = k + '|' + e[1] + (typeof e[2] === 'string' ? e[2] : ''), v = vis.get(c), w = k === 'toque' || k === 'bote' || k === 'choque' || k === 'pase' ? 8 : 22; if (v !== undefined && Math.abs(t - v) < w) return; vis.set(c, t); if (vis.size > 400) for (const [a, b] of vis) if (b < t - 200) vis.delete(a) }
    suceso(yo ? RED.espejoE(e) : e, t)
  };
  const meta = t => off === null ? 0 : t * 60 + off + Math.min(MAXA, rtt * 60 + 3);
  const rehaz = () => {
    M.re++; const v = S; S = RED.clona(C);
    if (nS < n) { nS = n; f = Math.max(f, n) }
    let t = n, i = 0; const l = pen;
    for (;;) { while (i < l.length && l[i][1] <= t) { RED.aplica(S, yo, l[i][2]); i++ } if (t >= nS) break; FUT.paso(S); t++; for (const e of S.ev) ve(e, t, 0); S.ev.length = 0 }
    const d = Math.hypot(S.p[S.man[yo] ? S.man[yo].i : yo * 5 + 4].x - v.p[S.man[yo] ? S.man[yo].i : yo * 5 + 4].x, S.p[S.man[yo] ? S.man[yo].i : yo * 5 + 4].z - v.p[S.man[yo] ? S.man[yo].i : yo * 5 + 4].z); M.err += d; M.errM = Math.max(M.errM, d); M.pre++;
    salto(v, S)
  };
  return {
    M, get S() { return S }, get C() { return C }, get n() { return n }, get rtt() { return rtt }, get va() { return va },
    get mudo() { return va ? ahora() - ult : 0 }, get adel() { return nS - n },
    recibe(d) {
      const t = ahora(), k = d[0];
      if (k === 'p') { const r = t - d[1] / 1000; if (r >= 0 && r < 5) rtt += (r - rtt) * (r < rtt ? .4 : .15); return }
      if (k === 't') {
        if (!va) return; const [, N, lg] = d; let mal = 0, i = 0; ult = t;
        const o = N - t * 60; off = off === null ? o : o > off ? off + (o - off) * .3 : off - .02;
        if (N <= n) { return }
        while (n < N) { while (i < lg.length && lg[i][0] <= n) { const [tk, e, or, qq] = lg[i++]; if (e === yo && qq) { const j = pen.findIndex(x => x[0] === qq); if (j >= 0) { if (Math.max(pen[j][1], 0) !== tk) { mal = 1; M.tar++ } pen.splice(j, 1) } else mal = 1 } else mal = 1; RED.aplica(C, e, or) } FUT.paso(C); n++; for (const e of C.ev) ve(e, n, 1); C.ev.length = 0 }
        if (mal || nS < n) rehaz(); return
      }
      if (k === 'f') {
        const [, N, e] = d, s = RED.saca(e, b0);
        if (va && N === n) { const x = Math.hypot(s.b.x - C.b.x, s.b.z - C.b.z); M.des += x; M.desM = Math.max(M.desM, x); M.fo = (M.fo || 0) + 1 }
        const nuevo = !va || Math.abs(N - n) > 90; C = s; n = N; va = 1; ult = t; if (off === null) off = N - t * 60;
        if (nuevo) { off = N - t * 60; pen = []; S = RED.clona(C); nS = n; f = Math.max(n, meta(t)); while (nS < Math.floor(f)) { FUT.paso(S); S.ev.length = 0; nS++ } salto(null, S) } else { pen = pen.filter(x => x[1] >= n - 40); rehaz() }
      }
    },
    // lo que pides se nota ya y se manda con el momento en que lo has pedido
    orden(o) { const r = RED.limpia(o, yo); if (!r || !va) return false; q++; pen.push([q, nS, r]); if (pen.length > 120) pen.shift(); M.or++; manda(['o', q, nS, r]); return RED.aplica(S, yo, r) },
    tic(dt) {
      if (!va) return; const t = ahora(); if (t - tp > 1) { tp = t; manda(['p', Math.round(t * 1000)]) }
      const m = meta(t), x = m - f; if (Math.abs(x) > 30) f = m; else f += dt * 60 * (1 + Math.max(-.12, Math.min(.12, x * .03)));
      f = Math.min(f, n + 45); let g = 0;
      while (nS + 1 <= f && g++ < 40) { if (S.est === 'fin') { nS++; continue } FUT.paso(S); nS++; for (const e of S.ev) ve(e, nS, 0); S.ev.length = 0; paso(S, nS) }
      return f - nS
    }
  }
};
if (typeof module !== 'undefined') module.exports = DUELO;
