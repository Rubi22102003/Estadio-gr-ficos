// Progresión: copas, camino, chapas, misiones, temporada y logros. Todas las cifras del juego se cambian aquí.
// Solo cuentas: ni pantalla ni guardado. Lo usan la web, las pruebas y el simulador.
const PROG = (() => {
  // ---------- copas
  const COP = {
    gana: 25, pierde: 20, empate: 3, // lo normal
    ajuste: 5,                       // lo más que sube o baja según la diferencia de nivel
    escudo: 3,                       // partidos, al estrenar arena, en los que no bajas de su puerta
    colchon: 60,                     // cuánto hay que caer por debajo de la puerta para volver a la arena anterior
    topeBots: 7500                   // contra bots no se pasa de aquí: lo de arriba es para jugar contra gente
  };
  const NIC = [0, 300, 700, 1200, 1800, 2500, 3300, 4200, 5500, 7000],
    ANT = [0, 60, 150, 260, 400, 600, 850, 1200, 1700, 2500]; // las puertas de antes, para traer a quien ya jugaba
  const ELI = [[7500, 'Diamante', '#8fe3ff'], [8200, 'Maestro', '#c79bff'], [9000, 'Gran Maestro', '#ff8fb0'], [10000, 'Leyenda del Barrio', '#ffc42e'], [11500, 'Inmortal', '#ff6a3c']];
  const arenaDe = m => { let i = 9; while (NIC[i] > m) i--; return i },
    elite = m => { let r = -1; ELI.forEach((e, i) => { if (m >= e[0]) r = i }); return r };
  // dificultad de los bots por arena: sube poco a poco, sin escalones
  const DIF = [.04, .2, .3, .36, .42, .5, .58, .66, .76, .86],
    nivel = a => { const d = DIF[a], k = a / 9; return { n: ['Patio', 'Barrio', 'Barrio', 'Distrito', 'Distrito', 'Ciudad', 'Ciudad', 'Ciudad', 'Leyenda', 'Leyenda'][a], dif: d, hab: Math.min(1, .15 + k * 1.05), lee: Math.min(1, k * 1.1), a } },
    fuerzaBot = a => 900 + a * 80; // valoración interna de esos bots
  // la valoración interna (mr) no se enseña: servirá para emparejar a gente parecida
  const espera = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
  const partido = (x, res, rival, gente, d0) => { // x: {cop, cmx, mr, esc, ar}. res: 1 gana, 0 empata, -1 pierde
    const mr = x.mr || 900, aj = Math.max(-COP.ajuste, Math.min(COP.ajuste, Math.round((rival - mr) / 50))),
      d = d0 != null ? d0 : res > 0 ? COP.gana + aj : res < 0 ? -COP.pierde + aj : COP.empate;
    let cop = x.cop + d, esc = x.esc || 0, prot = 0;
    const suelo = NIC[x.ar];
    if (res < 0 && esc > 0 && cop < suelo && x.cop >= suelo) { cop = suelo; prot = 1 }
    if (esc > 0) esc--;
    if (!gente && res > 0 && cop > COP.topeBots) cop = Math.max(x.cop, COP.topeBots);
    cop = Math.max(0, cop);
    const cmx = Math.max(x.cmx || 0, cop), n = arenaDe(cop);
    let ar = x.ar, sube = 0, baja = 0;
    if (n > ar) { if (n > arenaDe(x.cmx || 0)) { sube = 1; esc = COP.escudo } ar = n }
    else if (ar > 0 && cop < NIC[ar] - COP.colchon) { ar--; baja = 1 }
    return { cop, cmx, ar, esc, d0: d, d: cop - x.cop, prot, sube, baja, mr: Math.round(mr + 24 * ((res > 0 ? 1 : res < 0 ? 0 : .5) - espera(mr, rival))) };
  };
  // ---------- temporadas. Las copas no se tocan al cambiar
  const T0 = Date.UTC(2026, 11, 31, 23), SD = 35 * 864e5, // empieza el 1 de enero de 2027 (hora de España); cinco semanas cada una
    SEA = [['Los Reyes del Barrio', '#ff5a3c', '#7a1f12', 'Rey del barrio', 't1'], ['Fútbol Bajo las Estrellas', '#4f7dff', '#152a6b', 'Bajo las estrellas', 't2'], ['La Resistencia', '#2fb58a', '#0f4a39', 'De la resistencia', 't3'], ['Leyendas del Asfalto', '#8b95a5', '#2a3040', 'Leyenda del asfalto', 't4'], ['Camino a la Gloria', '#f2b73c', '#6b3f0c', 'A la gloria', 't5']];
  const tempo = t => { const i = Math.max(0, Math.floor((t - T0) / SD)), s = SEA[i % 5]; return { i, n: s[0], c: s[1], o: s[2], ti: s[3], ma: s[4], ini: T0 + i * SD, fin: T0 + (i + 1) * SD } };
  const LADS = { pj: 1, v: 2, as: 10, dia: 40 }; // ladrillos por partido, por ganar, por arena nueva y tope al día
  return { COP, NIC, arenaDe, fuerzaBot, partido, tempo, LADS };
})();

export {PROG};
