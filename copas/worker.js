// Copas: lo que no puede depender del navegador. Resultados de una sola vez, clasificaciones, ladrillos del muro y datos de uso sin nombres.
// Vive aparte del servidor de siempre (ruta /copas/*) y comparte su base de datos. No toca ninguna tabla que ya existiera.
import {PROG} from './prog.js';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
class Mal extends Error{constructor(m,s=400){super(m);this.s=s}}
const mal=(m,s)=>{throw new Mal(m,s)},seg=()=>Math.floor(Date.now()/1e3),hoy=()=>new Date(Date.now()+36e5).toISOString().slice(0,10);
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const ent=(v,a,b)=>{v=Number(v);return Number.isInteger(v)&&v>=a&&v<=b?v:mal('Dato no válido')};
export const TAB=[
'CREATE TABLE IF NOT EXISTS cp(n INTEGER PRIMARY KEY,kh TEXT,cop INTEGER DEFAULT 0,cmx INTEGER DEFAULT 0,ar INTEGER DEFAULT 0,esc INTEGER DEFAULT 0,mr INTEGER DEFAULT 900,pj INTEGER DEFAULT 0,v INTEGER DEFAULT 0,e INTEGER DEFAULT 0,g INTEGER DEFAULT 0,sea INTEGER DEFAULT 0,spts INTEGER DEFAULT 0,lad INTEGER DEFAULT 0,pue INTEGER DEFAULT 0,dia TEXT,dpj INTEGER DEFAULT 0,dlad INTEGER DEFAULT 0,dab INTEGER DEFAULT 0,at INTEGER)',
'CREATE INDEX IF NOT EXISTS cp_cop ON cp(cop)','CREATE INDEX IF NOT EXISTS cp_cmx ON cp(cmx)','CREATE INDEX IF NOT EXISTS cp_s ON cp(sea,spts)','CREATE INDEX IF NOT EXISTS cp_v ON cp(v)','CREATE INDEX IF NOT EXISTS cp_p ON cp(pue)',
// un billete por partido: se da al empezar y se gasta una sola vez
'CREATE TABLE IF NOT EXISTS cpt(id TEXT PRIMARY KEY,n INTEGER,a INTEGER,ini INTEGER,st INTEGER DEFAULT 0,r TEXT)','CREATE INDEX IF NOT EXISTS cpt_n ON cpt(n,st)',
'CREATE TABLE IF NOT EXISTS cpm(n INTEGER,id TEXT,c INTEGER,at INTEGER,PRIMARY KEY(n,id))',
'CREATE TABLE IF NOT EXISTS cps(n INTEGER,sea INTEGER,pts INTEGER,cop INTEGER,PRIMARY KEY(n,sea))',
'CREATE TABLE IF NOT EXISTS cpu(d TEXT,k TEXT,c INTEGER DEFAULT 0,PRIMARY KEY(d,k))','CREATE TABLE IF NOT EXISTS cpl(k TEXT PRIMARY KEY,c INTEGER,exp INTEGER)'];
let ok;const tablas=db=>ok||(ok=db.batch(TAB.map(x=>db.prepare(x))).catch(e=>{ok=null;throw e}));
const quien=async(db,req)=>{const k=(/(?:^|;\s*)sid=([A-Z0-9]{32})/.exec(req.headers.get('cookie')||'')||[])[1];if(!k)return null;return await db.prepare('SELECT m.n,m.usr,m.kh FROM ses s JOIN members m ON m.kh=s.g WHERE s.h=? AND s.exp>?').bind(await sha(k),seg()).first()};
const freno=async(db,req,q,max)=>{const h=Math.floor(seg()/3600),k=(await sha(`${q}|${req.headers.get('cf-connecting-ip')||'x'}|${h}`)).slice(0,24),r=await db.prepare('INSERT INTO cpl VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET c=c+1 RETURNING c').bind(k,h+1).first();if(r.c===1&&Math.random()<.05)await db.prepare('DELETE FROM cpl WHERE exp<?').bind(h).run();if(r.c>max)mal('Demasiado seguido. Prueba dentro de un rato.',429)};
// la ficha de copas; si el número de socio cambió de dueño, empieza de cero. Cierra la temporada pasada y los partidos abandonados
async function ficha(db,y){let f=await db.prepare('SELECT * FROM cp WHERE n=?').bind(y.n).first();if(f&&f.kh!==y.kh){await db.batch(['cp','cpt','cpm','cps'].map(t=>db.prepare(`DELETE FROM ${t} WHERE n=?`).bind(y.n)));f=null}
 const S=PROG.tempo(Date.now()).i,d=hoy();if(!f){await db.prepare('INSERT OR IGNORE INTO cp(n,kh,sea,dia,at) VALUES(?,?,?,?,?)').bind(y.n,y.kh,S,d,seg()).run();f=await db.prepare('SELECT * FROM cp WHERE n=?').bind(y.n).first()}
 if(f.sea!==S){await db.batch([db.prepare('INSERT OR IGNORE INTO cps SELECT n,sea,spts,cop FROM cp WHERE n=? AND sea=?').bind(y.n,f.sea),db.prepare('UPDATE cp SET sea=?,spts=0 WHERE n=? AND sea=?').bind(S,y.n,f.sea)]);f.sea=S;f.spts=0}
 if(f.dia!==d){await db.prepare('UPDATE cp SET dia=?,dpj=0,dlad=0,dab=0 WHERE n=? AND dia IS NOT ?').bind(d,y.n,d).run();f.dia=d;f.dpj=f.dlad=f.dab=0}return f}
const sale=f=>({cop:f.cop,cmx:f.cmx,ar:f.ar,pj:f.pj,v:f.v,spts:f.spts,sea:f.sea,lad:f.lad,pue:f.pue});
// partidos empezados y nunca acabados: pasado un día cuentan como derrota. El primero de cada día se perdona (se va la conexión, llaman por teléfono)
async function abandonos(db,f){const l=(await db.prepare('SELECT id,a FROM cpt WHERE n=? AND st=0 AND ini<?').bind(f.n,seg()-86400).all()).results;for(const t of l){const r=await db.prepare('UPDATE cpt SET st=3 WHERE id=? AND st=0').bind(t.id).run();if(!r.meta.changes)continue;f.dab++;if(f.dab>1){const q=PROG.partido(f,-1,PROG.fuerzaBot(t.a));Object.assign(f,{cop:q.cop,ar:q.ar,esc:q.esc,spts:Math.max(0,f.spts+q.d)})}}if(l.length)await db.prepare('UPDATE cp SET dab=?,cop=?,ar=?,esc=?,spts=? WHERE n=?').bind(f.dab,f.cop,f.ar,f.esc,f.spts,f.n).run()}
const EV=/^(ini|fin|aba|rev|tut|pri|err|lento|obj|asc|lab|(ar|pj|po|eq|dur|ses|niv)[-:][a-z0-9-]{1,14})$/;
export default{async fetch(req,env){const u=new URL(req.url),p=u.pathname.replace(/^\/copas/,''),db=env.DB;try{await tablas(db);
if(req.method==='POST'){const o=req.headers.get('origin');if(o&&new URL(o).host!==u.host)mal('No válido',403);if(!/application\/json/.test(req.headers.get('content-type')||''))mal('No válido',415)}else if(req.method!=='GET')mal('No válido',405);
const body=async()=>{const t=await req.text();if(t.length>4000)mal('Demasiado largo',413);try{const j=JSON.parse(t);return j&&typeof j==='object'?j:mal('No válido')}catch(e){mal('No válido')}};
if(p==='/ev'&&req.method==='POST'){await freno(db,req,'ev',60);const b=await body(),l=Object.entries(b.k||{}).filter(([k,v])=>EV.test(k)&&Number.isInteger(v)&&v>0).slice(0,40),d=hoy();if(l.length)await db.batch(l.map(([k,v])=>db.prepare('INSERT INTO cpu VALUES(?,?,?) ON CONFLICT(d,k) DO UPDATE SET c=c+excluded.c').bind(d,k,Math.min(v,50))));return J({ok:1})}
if(p==='/muro'&&req.method==='GET'){const r=await db.prepare('SELECT COALESCE(SUM(pue),0) t,COUNT(CASE WHEN pue>0 THEN 1 END) g FROM cp').first(),y=await quien(db,req),f=y&&await ficha(db,y);return J({t:r.t,g:r.g,yo:f?sale(f):null})}
if(p==='/tabla'&&req.method==='GET'){const k=u.searchParams.get('k'),C={cop:'cop',cmx:'cmx',sea:'spts',v:'v',lad:'pue'}[k]||mal('No válido'),S=PROG.tempo(Date.now()).i,w=k==='sea'?`AND c.sea=${S}`:'',y=await quien(db,req);const l=(await db.prepare(`SELECT c.n,m.usr,c.${C} x FROM cp c JOIN members m ON m.n=c.n AND m.kh=c.kh WHERE c.${C}>0 AND m.usr IS NOT NULL ${w} ORDER BY c.${C} DESC,c.at LIMIT 50`).all()).results;let yo=null;if(y){const f=await ficha(db,y);if(f[C]>0)yo={p:(await db.prepare(`SELECT COUNT(*) c FROM cp c JOIN members m ON m.n=c.n AND m.kh=c.kh WHERE c.${C}>? ${w}`).bind(f[C]).first()).c+1,x:f[C]}}return J({l:l.map((r,i)=>[i&&l[i-1].x===r.x?0:i+1,r.usr,r.x,y&&r.n===y.n?1:0]),yo})}
const y=await quien(db,req);if(!y)mal('Primero entra con tu cuenta.',401);const f=await ficha(db,y);
if(p==='/yo'&&req.method==='GET'){const h=(await db.prepare('SELECT sea,pts FROM cps WHERE n=? ORDER BY sea DESC LIMIT 12').bind(y.n).all()).results;return J({...sale(f),h})}
if(req.method!=='POST')mal('No encontrado',404);
if(p==='/empieza'){const b=await body(),a=ent(b.a,0,9);if(f.dpj>=80)mal('Por hoy ya no cuentan más partidos.',429);await abandonos(db,f);const id=crypto.randomUUID().replace(/-/g,'');await db.batch([db.prepare('INSERT INTO cpt(id,n,a,ini) VALUES(?,?,?,?)').bind(id,y.n,a,seg()),db.prepare('UPDATE cp SET dpj=dpj+1 WHERE n=?').bind(y.n),db.prepare('DELETE FROM cpt WHERE n=? AND st>0 AND ini<?').bind(y.n,seg()-604800)]);return J({t:id})}
if(p==='/acaba'){const b=await body(),id=String(b.t||'');if(!/^[0-9a-f]{32}$/.test(id))mal('No válido');const t=await db.prepare('SELECT * FROM cpt WHERE id=? AND n=?').bind(id,y.n).first();if(!t)mal('Ese partido no existe.',404);if(t.st===1)return J({...JSON.parse(t.r),yo:sale(f),rep:1});if(t.st)mal('Ese partido ya se cerró.',409);
 const ab=b.ab?1:0,A=ent(b.a,0,25),B=ent(b.b,0,25),du=seg()-t.ini;if(!ab&&(A===B&&du<170||du<165))mal('El partido no ha durado lo que tiene que durar.',422);if(!ab&&A+B>du/5)mal('Ese marcador no cuadra.',422);
 const res=ab?-1:A>B?1:A<B?-1:0,ra=PROG.fuerzaBot(t.a);let q=PROG.partido(f,res,ra);
 // ganar a bots de una arena por debajo de la suya vale la mitad
 if(res>0&&t.a<f.ar){const d=Math.floor(q.d/2);q={...q,cop:f.cop+d,cmx:Math.max(f.cmx,f.cop+d),ar:f.ar,sube:0,d}}
 const l0=ab?0:PROG.LADS.pj+(res>0?PROG.LADS.v:0),lx=Math.min(l0,Math.max(0,PROG.LADS.dia-f.dlad)),la=q.sube?PROG.LADS.as*(q.ar-PROG.arenaDe(f.cmx)):0,R={d:q.d,lad:lx+la,sube:q.sube};
 const r=await db.prepare("UPDATE cpt SET st=1,r=? WHERE id=? AND st=0").bind(JSON.stringify(R),id).run();if(!r.meta.changes)return J({...R,yo:sale(await ficha(db,y)),rep:1});
 await db.prepare('UPDATE cp SET cop=?,cmx=?,ar=?,esc=?,mr=?,pj=pj+1,v=v+?,e=e+?,g=g+?,spts=MAX(0,spts+?),lad=lad+?,dlad=dlad+?,at=? WHERE n=?').bind(q.cop,q.cmx,q.ar,q.esc,q.mr,res>0?1:0,res?0:1,ab?0:A,q.d,R.lad,lx,seg(),y.n).run();return J({...R,yo:sale(await ficha(db,y))})}
if(p==='/pon'){const b=await body(),c=ent(b.c,1,500),id=String(b.id||'');if(!/^[a-z0-9]{8,24}$/.test(id))mal('No válido');
 // en una sola transacción: se apunta la mano y se gastan los ladrillos; si se repite el envío, no cambia nada
 const r=await db.batch([db.prepare('INSERT OR IGNORE INTO cpm SELECT ?1,?2,?3,?4 WHERE (SELECT lad FROM cp WHERE n=?1)>=?3').bind(y.n,id,c,seg()),db.prepare('UPDATE cp SET lad=lad-?3,pue=pue+?3 WHERE n=?1 AND lad>=?3 AND changes()>0 AND EXISTS(SELECT 1 FROM cpm WHERE n=?1 AND id=?2)').bind(y.n,id,c)]);
 const m=await db.prepare('SELECT COALESCE(SUM(pue),0) t,COUNT(CASE WHEN pue>0 THEN 1 END) g FROM cp').first();return J({ok:r[1].meta.changes?1:0,t:m.t,g:m.g,yo:sale(await ficha(db,y))})}
mal('No encontrado',404)}catch(e){if(e instanceof Mal)return J({error:e.message},e.s);console.error('copas',e.stack||e);return J({error:'Algo ha fallado. Prueba otra vez.'},500)}}};
