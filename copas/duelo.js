// El duelo: la cola que empareja y el partido que manda. El partido entero (balón, poderes, reloj, marcador) se calcula aquí; los móviles solo piden cosas
import {DurableObject} from 'cloudflare:workers';
import {FUT,RED,PJS} from './motor.js';
import {tablas} from './base.js';
import {cierra,cuenta,vistos,cara,equipo,TOPE} from './online.js';
const hex=()=>crypto.randomUUID().replace(/-/g,''),par=()=>{const[c,s]=Object.values(new WebSocketPair());return[c,s]},di=(w,m)=>{try{w.send(typeof m==='string'?m:JSON.stringify(m))}catch(e){}},cierraW=(w,c,m)=>{try{w.close(c,m)}catch(e){}};
const lee=(m,max)=>{if(typeof m!=='string'||m.length>max)return null;try{const d=JSON.parse(m);return Array.isArray(d)?d:null}catch(e){return null}};
export const DIA9=380; // partidos al día: lo que aguanta el plan gratis dejando sitio a lo demás. Es un cálculo, no una prueba
// ---------- la cola
export class Cola extends DurableObject{
 constructor(c,e){super(c,e);this.t=null}
 l(){return this.ctx.getWebSockets().map(w=>[w,w.deserializeAttachment()]).filter(x=>x[1]&&x[0].readyState===1)}
 async fetch(req){const y=JSON.parse(decodeURIComponent(req.headers.get('x-yo')));const[c,s]=par();if(this.ctx.getWebSockets().length>=1000)return new Response('llena',{status:503});this.ctx.acceptWebSocket(s);s.serializeAttachment({y,t:Date.now(),li:0});return new Response(null,{status:101,webSocket:c})}
 async webSocketMessage(w,m){const a=w.deserializeAttachment(),d=lee(m,600);if(!a||!d)return;
  if(d[0]==='p'){di(w,['p',d[1]]);return}
  if(d[0]!=='busca'||a.li)return;const o=d[1]||{},eq=equipo(o.eq),cod=/^[A-HJ-NP-Z2-9]{5}$/.test(o.cod||'')?o.cod:'';if(!eq){di(w,['no','Ese equipo no vale.']);cierraW(w,4000,'equipo');return}
  Object.assign(a,{li:1,t:Date.now(),eq,tac:RED.tactica(o.tac),cod,cre:o.cre?1:0,rk:cod&&!o.rk?0:1});
  for(const[v,b]of this.l())if(v!==w&&b.li&&a.y.n&&b.y.n===a.y.n){di(v,['no','Has abierto la búsqueda en otro sitio.']);v.serializeAttachment(null);cierraW(v,4001,'otra')}
  // un código es para dos: el que lo crea y quien lo abre
  if(cod){const g=this.l().filter(x=>x[1].li&&x[1].cod===cod);if(g.length>2){di(w,['no','Esa sala ya está llena.']);cierraW(w,4002,'llena');return}}
  w.serializeAttachment(a);this.dice(w,a);await this.mira()}
 dice(w,a){const n=this.l().filter(x=>x[1].li&&!x[1].cod).length;di(w,['cola',{n:Math.max(0,n-(a.cod?0:1))}])}
 // cuánta diferencia se acepta: empieza en 90 puntos y crece con la espera; a los 20 segundos vale cualquiera
 vale(a,b,t){if(a.cod||b.cod)return a.cod===b.cod&&(a.y.n!==b.y.n||!a.y.n);if(a.y.n&&a.y.n===b.y.n)return false;if(a.y.bl.includes(b.y.n)||b.y.bl.includes(a.y.n))return false;const e=Math.min(t-a.t,t-b.t)/1e3,E=Math.max(t-a.t,t-b.t)/1e3;if(a.y.co!==b.y.co&&E<8)return false;if(!a.y.n!==!b.y.n&&E<4)return false;return E>20||Math.abs(a.y.r-b.y.r)<=90+E*30+e*10}
 async mira(){if(this.oc)return void(this.ot=1);this.oc=1;try{do{this.ot=0;const t=Date.now(),l=this.l().filter(x=>x[1].li).sort((x,y)=>x[1].t-y[1].t);for(let i=0;i<l.length;i++){const[w,a]=l[i];if(!a||l[i].ya)continue;let m=null,md=1e9;for(let j=i+1;j<l.length;j++){if(l[j].ya||!this.vale(a,l[j][1],t))continue;const q=Math.abs(a.y.r-l[j][1].y.r);if(q<md){md=q;m=l[j]}}if(m){l[i].ya=m.ya=1;await this.junta(l[i],m)}}}while(this.ot)}finally{this.oc=0}
  // solo hay que volver a mirar si hay dos o más esperando; con uno, se duerme y no gasta
  clearTimeout(this.t);this.t=null;if(this.l().filter(x=>x[1].li).length>1)this.t=setTimeout(()=>this.mira(),1500)}
 async junta(A,B){const d=new Date().toISOString().slice(0,10),g=(await this.ctx.storage.get('dia'))||{d,n:0};if(g.d!==d){g.d=d;g.n=0}if(g.n>=DIA9){for(const[w]of[A,B]){di(w,['no','Hoy ya se han llenado los partidos contra gente. Vuelven mañana.']);w.serializeAttachment(null);cierraW(w,4003,'dia')}return}g.n++;await this.ctx.storage.put('dia',g);
  for(const[w,a]of[A,B]){a.li=0;w.serializeAttachment(a)}const id=hex(),k=[hex(),hex()],X=[A,B].map(x=>x[1]),cod=X[0].cod,c={id,k,ti:cod?'a':X[0].y.n&&X[1].y.n?'r':'x',cod,sem:crypto.getRandomValues(new Int32Array(1))[0]|1,eq:X.map(a=>a.eq),tac:X.map(a=>a.tac),j:X.map(a=>({n:a.y.n,kh:a.y.kh,nom:a.y.nom,cop:a.y.cop,ar:a.y.ar})),ar:Math.min(X[0].y.ar,X[1].y.ar),reloj:+this.env.RELOJ||180,esp:X.map(a=>Math.round((Date.now()-a.t)/1e3))};
  try{const r=await this.env.PARTIDO.get(this.env.PARTIDO.idFromName(id),{locationHint:{NA:'enam',SA:'sam',AS:'apac',OC:'oc',AF:'afr'}[X[0].y.co===X[1].y.co?X[0].y.co:'EU']||'weur'}).fetch('https://x/ini',{method:'POST',body:JSON.stringify(c)});if(!r.ok)throw Error('ini '+r.status);[A,B].forEach(([w],i)=>{di(w,['ya',{id,k:k[i]}]);w.serializeAttachment(null);cierraW(w,1000,'ya')})}catch(e){console.error('junta',e);[A,B].forEach(([w])=>{di(w,['no','No se ha podido abrir el partido. Prueba otra vez.']);cierraW(w,4004,'mal')})}}
 webSocketClose(w){w.serializeAttachment(null);cierraW(w,1000,'')}
 webSocketError(w){w.serializeAttachment(null)}}
// ---------- el partido
const ESP=14e3,PREV=7e3,AUS=45e3,REV=3e4,FOTO=30,PASO=50,FR=8;
export class Partido extends DurableObject{
 constructor(c,e){super(c,e);this.c=null;this.w=[null,null];this.iv=null;c.blockConcurrencyWhile(async()=>{const q=await c.storage.get('c');if(q){this.c=q;if(q.f==='juego'||q.f==='previa'||q.f==='espera'&&Date.now()-q.t>ESP){q.f='nulo';q.por='servidor';await c.storage.put('c',q)}}})}
 async fetch(req){const u=new URL(req.url);if(u.pathname==='/ini'&&req.method==='POST'&&u.host==='x'){if(this.c)return new Response('ya',{status:409});const c=await req.json();try{await tablas(this.env.DB);c.cj=[0,0,0];if(c.j[0].n&&c.j[1].n){c.cj=await cara(this.env.DB,c.j[0].n,c.j[1].n,c.j[0].kh,c.j[1].kh);if(c.ti==='r'&&await vistos(this.env.DB,c.j[0].n,c.j[1].n)>=TOPE)c.ti='t'}}catch(e){console.error('ini',e);c.cj=[0,0,0]}this.c={...c,f:'espera',t:Date.now(),nr:0};await this.ctx.storage.put('c',this.c);await this.ctx.storage.setAlarm(Date.now()+15*60e3);this.tE=setTimeout(()=>this.nadie(),ESP);return new Response('ok')}
  if(req.headers.get('upgrade')!=='websocket')return new Response('no',{status:426});const[c,s]=par();if(!this.c){s.accept();di(s,['nulo','viejo']);cierraW(s,4005,'viejo');return new Response(null,{status:101,webSocket:c})}
  s.accept();s.e=-1;const tt=setTimeout(()=>{if(s.e<0)cierraW(s,4006,'quien')},5000);s.addEventListener('message',m=>{try{this.llega(s,m.data)}catch(e){console.error('llega',e.stack||e)}});const fu=()=>{clearTimeout(tt);if(s.e>=0&&this.w[s.e]===s)this.seVa(s.e)};s.addEventListener('close',()=>{cierraW(s,1000,'');fu()});s.addEventListener('error',fu);return new Response(null,{status:101,webSocket:c})}
 async alarm(){if(this.iv){await this.ctx.storage.setAlarm(Date.now()+10*60e3);return}for(const w of this.w)w&&cierraW(w,1000,'fin');await this.ctx.storage.deleteAll();this.c=null}
 todos(m){const t=typeof m==='string'?m:JSON.stringify(m);for(const w of this.w)w&&di(w,t)}
 guarda(f,x){Object.assign(this.c,{f},x);return this.ctx.storage.put('c',this.c)}
 cfg(e){const c=this.c;return{e,id:c.id,ti:c.ti,cod:c.cod,sem:c.sem,eq:c.eq,tac:c.tac,nom:c.j.map(x=>x.nom),cop:c.j.map(x=>x.cop),cta:c.j.map(x=>x.n?1:0),cj:c.cj,ar:c.ar,ver:RED.VER}}
 llega(w,m){const d=lee(m,300);if(!d)return;const t=Date.now();
  if(w.e<0){if(d[0]!=='soy')return;const e=this.c?this.c.k.indexOf(d[1]):-1;if(e<0){di(w,['nulo','viejo']);cierraW(w,4007,'quien');return}const v=this.w[e];w.e=e;w.b={n:50,t};this.w[e]=w;if(v){v.e=-1;cierraW(v,4001,'otra')}this.entra(e);return}
  const b=w.b;b.n=Math.min(50,b.n+(t-b.t)*.03);b.t=t;if(b.n<1){this.av(w.e,'prisa');return}b.n--;const e=w.e,k=d[0],c=this.c;
  if(k==='p')di(w,['p',d[1]]);
  else if(k==='o'){if(this.s&&c.f==='juego'){const o=RED.limpia(d[3],e);if(!o){this.av(e,'rara');return}const q=Number.isInteger(d[1])?d[1]:0,tk=Number.isInteger(d[2])?Math.max(this.n,Math.min(this.n+24,d[2])):this.n;if(d[2]-this.n>90)this.av(e,'adelantada');this.co.push([tk,e,o,q]);this.ui[e]=this.n;if(this.ia[e]===2)this.pon(e,0)}else if(c.f==='previa'&&d[3]&&d[3].t==='orden'){const o=RED.limpia(d[3],e);o&&(this.pr[e]=o)}}
  else if(k==='listo'){if(c.f==='previa'){this.li[e]=1;this.todos(['li',e]);if(this.li[0]&&this.li[1]&&!this.ade){this.ade=1;clearTimeout(this.tP);this.tP=setTimeout(()=>this.saca(),900);this.todos(['previa',900])}}}
  else if(k==='fr'){if(Number.isInteger(d[1])&&d[1]>=0&&d[1]<FR&&t-(w.fr||0)>1800){w.fr=t;const o=this.w[1-e];o&&di(o,['fr',d[1]])}}
  else if(k==='adios'){if(c.f==='juego'){this.acaba(e);return}else if(c.f==='previa'||c.f==='espera')this.nulo('fuera',e);else if(c.f==='fin'){const o=this.w[1-e];o&&di(o,['rev',-1])}w.e=-1;this.w[e]=null;cierraW(w,1000,'adios')}
  else if(k==='rev'){if(c.f!=='fin'||!this.w[1-e])return di(w,['rev',-1]);this.re[e]=1;const o=this.w[1-e];if(this.re[1-e])this.otra();else{di(o,['rev',1]);di(w,['rev',0])}}}
 av(e,q){this.avs=this.avs||[{},{}];this.avs[e][q]=(this.avs[e][q]||0)+1}
 entra(e){const c=this.c,w=this.w[e];di(w,['cfg',this.cfg(e)]);if(c.f==='nulo'){di(w,['nulo',c.por]);cierraW(w,4005,'nulo');return}if(c.f==='fin'){di(w,['fin',this.rf?this.rf[e]:{a:c.r[0],b:c.r[1],por:c.po}]);return}
  if(c.f==='espera'){if(this.w[0]&&this.w[1])this.previa();return}if(c.f==='previa'){di(w,['previa',Math.max(0,this.hP-Date.now())]);return}
  if(c.f==='juego'){if(this.ia[e])this.pon(e,0);this.fu[e]=0;this.todos(['riv',e,1]);this.mandaF(w)}}
 seVa(e){this.w[e]=null;const c=this.c;if(!c)return;if(c.f==='juego'){this.fu[e]=Date.now();this.pon(e,1);this.todos(['riv',e,0,AUS/1e3])}else if(c.f==='fin'){const o=this.w[1-e];o&&di(o,['rev',-1])}}
 // si quien se ha ido vuelve, recupera el mando; mientras, sus compañeros se llevan solos. 2: está, pero no toca nada
 pon(e,v){this.ia[e]=v;this.co.push([this.n,e,{t:'_ia',on:v?1:0},0])}
 nadie(){if(this.c&&this.c.f==='espera')this.nulo('noviene')}
 nulo(p,e){clearTimeout(this.tP);clearTimeout(this.tE);this.guarda('nulo',{por:p});this.w.forEach((w,i)=>{if(w&&i!==e){di(w,['nulo',p]);cierraW(w,4005,'nulo')}});this.w=[null,null];cuenta(this.env.DB,'onl-nulo')}
 previa(){clearTimeout(this.tE);this.li=[0,0];this.pr=[null,null];this.re=[0,0];this.ade=0;this.rf=null;this.hP=Date.now()+PREV;this.guarda('previa');this.todos(['previa',PREV]);this.tP=setTimeout(()=>this.saca(),PREV)}
 saca(){const c=this.c;if(!c||c.f!=='previa')return;this.guarda('juego');this.s=RED.monta(c);this.b0=RED.monta(c);this.n=0;this.co=[];this.ui=[0,0];this.ia=[0,0];this.fu=[0,0];this.avs=null;this.go=[];this.or=0;this.pr.forEach((o,e)=>o&&RED.aplica(this.s,e,o));this.t0=Date.now();this.tI=this.t0;this.ult=[];cuenta(this.env.DB,'onl-ini');this.foto();[0,1].forEach(e=>{if(!this.w[e])this.seVa(e)});this.iv=setInterval(()=>{try{this.tic()}catch(x){console.error('tic',x.stack||x);this.para();this.nulo('servidor')}},PASO)}
 para(){clearInterval(this.iv);this.iv=null}
 foto(){const t=JSON.stringify(RED.empaca(this.s));this.s=RED.saca(JSON.parse(t),this.b0);this.uF=t;this.nF=this.n;this.todos(`["f",${this.n},${t}]`)}
 mandaF(w){di(w,`["f",${this.n},${JSON.stringify(RED.empaca(this.s))}]`);this.pF=1}
 tic(){const s=this.s,h=Date.now();let m=Math.floor((h-this.t0)*.06)-this.n;if(m>45){this.t0=h-this.n/.06;m=3}if(m<1)return;const lg=[];
  for(;m>0&&s.est!=='fin'&&this.s===s;m--){if(this.co.length){const q=[];for(const o of this.co)if(o[0]<=this.n){RED.aplica(s,o[1],o[2]);lg.push([this.n,o[1],o[2],o[3]])}else q.push(o);this.co=q}FUT.paso(s);this.n++;for(const e of s.ev){if(e[0]==='gol')this.go.push([e[1],Math.round(s.t),s.p[e[2]].pj,e[3]?1:0]);if(e[0]==='oro')this.or=1}s.ev.length=0}
  this.todos(['t',this.n,lg]);if(s.est==='fin'){this.acaba(-1);return}
  if(this.n-this.nF>=FOTO||this.pF){this.pF=0;this.foto()}
  for(const e of[0,1]){if(this.w[e]&&!this.ia[e]&&this.n-this.ui[e]>1200)this.pon(e,2);if(this.ia[e]===2&&this.n-this.ui[e]>4500){this.acaba(e,'ausente');return}if(this.fu[e]&&h-this.fu[e]>AUS){if(this.fu[1-e]){this.para();this.nulo('nadie');return}this.acaba(e,'ausente');return}}}
 // ab: quién lo ha dejado a medias (-1 nadie). Dejarlo cuenta como perder por tres
 async acaba(ab,por){if(this.c.f!=='juego')return;this.para();const s=this.s,c=this.c;let[a,b]=s.g;if(ab===0){a=0;b=Math.max(3,b)}else if(ab===1){b=0;a=Math.max(3,a)}const po=ab<0?(this.or?'oro':'tiempo'):por||'deja';c.f='fin';await this.guarda('fin',{r:[a,b],po});
  const du=Math.round((Date.now()-this.tI)/1e3),pj=[0,1].map(e=>s.p.slice(e*5,e*5+5).map(p=>({k:p.pj,...p.st,km:Math.round(p.st.km)})));let R=[null,null],ok=1;const M={id:c.id,ti:c.ti,a,b,j:c.j,ab,po,du,eq:c.eq,st:s.st,pj,gol:this.go,av:this.avs||0};
  for(let i=0;i<3;i++)try{R=await cierra(this.env.DB,M);ok=1;break}catch(e){ok=0;console.error('cierra',e.stack||e);await new Promise(r=>setTimeout(r,400*(i+1)))}
  this.rf=[0,1].map(e=>({a,b,por:po,ab,ti:c.ti,id:c.id,pj,st:s.st,hg:this.go.map(g=>[g[0],Math.max(0,c.reloj-g[1])]),oro:this.or,x:R[e],ok,du}));this.w.forEach((w,e)=>w&&di(w,['fin',this.rf[e]]));cuenta(this.env.DB,'onl-fin');if(ab>=0)cuenta(this.env.DB,'onl-deja');
  this.tR=setTimeout(()=>{if(this.c&&this.c.f==='fin')this.w.forEach(w=>w&&cierraW(w,1000,'fin'))},REV)}
 // la revancha es otro partido, con su propio número: las mismas reglas y el mismo tope al día
 async otra(){clearTimeout(this.tR);const c=this.c;c.nr++;c.id=hex();c.sem=crypto.getRandomValues(new Int32Array(1))[0]|1;try{if(c.j[0].n&&c.j[1].n){c.cj=await cara(this.env.DB,c.j[0].n,c.j[1].n,c.j[0].kh,c.j[1].kh);if(c.ti==='r'&&await vistos(this.env.DB,c.j[0].n,c.j[1].n)>=TOPE)c.ti='t'}}catch(e){}cuenta(this.env.DB,'onl-rev');this.w.forEach((w,e)=>w&&di(w,['cfg',this.cfg(e)]));if(this.w[0]&&this.w[1])this.previa();else this.nulo('fuera')}
}
