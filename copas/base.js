// Copas: lo que no puede depender del navegador. Resultados de una sola vez, clasificaciones, ladrillos del muro y datos de uso sin nombres.
// Vive aparte del servidor de siempre (ruta /copas/*) y comparte su base de datos. No toca ninguna tabla que ya existiera.
import {PROG} from './prog.js';
export {PROG};
export const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export class Mal extends Error{constructor(m,s=400){super(m);this.s=s}}
export const mal=(m,s)=>{throw new Mal(m,s)},seg=()=>Math.floor(Date.now()/1e3),hoy=()=>new Date(Date.now()+36e5).toISOString().slice(0,10);
export const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export const ent=(v,a,b)=>{v=Number(v);return Number.isInteger(v)&&v>=a&&v<=b?v:mal('Dato no válido')};
export const TAB=[
'CREATE TABLE IF NOT EXISTS cp(n INTEGER PRIMARY KEY,kh TEXT,cop INTEGER DEFAULT 0,cmx INTEGER DEFAULT 0,ar INTEGER DEFAULT 0,esc INTEGER DEFAULT 0,mr INTEGER DEFAULT 900,pj INTEGER DEFAULT 0,v INTEGER DEFAULT 0,e INTEGER DEFAULT 0,g INTEGER DEFAULT 0,sea INTEGER DEFAULT 0,spts INTEGER DEFAULT 0,lad INTEGER DEFAULT 0,pue INTEGER DEFAULT 0,dia TEXT,dpj INTEGER DEFAULT 0,dlad INTEGER DEFAULT 0,dab INTEGER DEFAULT 0,at INTEGER)',
'CREATE INDEX IF NOT EXISTS cp_cop ON cp(cop)','CREATE INDEX IF NOT EXISTS cp_cmx ON cp(cmx)','CREATE INDEX IF NOT EXISTS cp_s ON cp(sea,spts)','CREATE INDEX IF NOT EXISTS cp_v ON cp(v)','CREATE INDEX IF NOT EXISTS cp_p ON cp(pue)',
// un billete por partido: se da al empezar y se gasta una sola vez
'CREATE TABLE IF NOT EXISTS cpt(id TEXT PRIMARY KEY,n INTEGER,a INTEGER,ini INTEGER,st INTEGER DEFAULT 0,r TEXT)','CREATE INDEX IF NOT EXISTS cpt_n ON cpt(n,st)',
'CREATE TABLE IF NOT EXISTS cpm(n INTEGER,id TEXT,c INTEGER,at INTEGER,PRIMARY KEY(n,id))',
'CREATE TABLE IF NOT EXISTS cps(n INTEGER,sea INTEGER,pts INTEGER,cop INTEGER,PRIMARY KEY(n,sea))',
'CREATE TABLE IF NOT EXISTS cpu(d TEXT,k TEXT,c INTEGER DEFAULT 0,PRIMARY KEY(d,k))','CREATE TABLE IF NOT EXISTS cpl(k TEXT PRIMARY KEY,c INTEGER,exp INTEGER)',
// contra gente: valoración (r) con su duda (u), copas ganadas a personas (oc), código para amigos (pid) e intimidad (pv)
'CREATE TABLE IF NOT EXISTS ol(n INTEGER PRIMARY KEY,kh TEXT,pid TEXT UNIQUE,r REAL DEFAULT 900,u REAL DEFAULT 350,oc INTEGER DEFAULT 0,pj INTEGER DEFAULT 0,v INTEGER DEFAULT 0,e INTEGER DEFAULT 0,d INTEGER DEFAULT 0,ra INTEGER DEFAULT 0,ab INTEGER DEFAULT 0,pv INTEGER DEFAULT 0,at INTEGER)','CREATE INDEX IF NOT EXISTS ol_oc ON ol(oc)',
'CREATE TABLE IF NOT EXISTS olm(id TEXT PRIMARY KEY,at INTEGER,du INTEGER,ti TEXT,a INTEGER,b INTEGER,na INTEGER,nb INTEGER,ka TEXT,kb TEXT,da INTEGER,db INTEGER,ra REAL,rb REAL,po TEXT,x TEXT)','CREATE INDEX IF NOT EXISTS olm_a ON olm(na,at)','CREATE INDEX IF NOT EXISTS olm_b ON olm(nb,at)',
'CREATE TABLE IF NOT EXISTS ola(a INTEGER,b INTEGER,st INTEGER,at INTEGER,PRIMARY KEY(a,b))','CREATE INDEX IF NOT EXISTS ola_b ON ola(b,st)',
'CREATE TABLE IF NOT EXISTS olr(id TEXT,de INTEGER,a INTEGER,mo TEXT,at INTEGER,PRIMARY KEY(id,de))','CREATE TABLE IF NOT EXISTS oli(de INTEGER,a INTEGER,cod TEXT,exp INTEGER,PRIMARY KEY(de,a))'];
let ok;export const tablas=db=>ok||(ok=db.batch(TAB.map(x=>db.prepare(x))).catch(e=>{ok=null;throw e}));
export const quien=async(db,req)=>{const k=(/(?:^|;\s*)sid=([A-Z0-9]{32})/.exec(req.headers.get('cookie')||'')||[])[1];if(!k)return null;return await db.prepare('SELECT m.n,m.usr,m.kh FROM ses s JOIN members m ON m.kh=s.g WHERE s.h=? AND s.exp>?').bind(await sha(k),seg()).first()};
export const freno=async(db,req,q,max)=>{const h=Math.floor(seg()/3600),k=(await sha(`${q}|${req.headers.get('cf-connecting-ip')||'x'}|${h}`)).slice(0,24),r=await db.prepare('INSERT INTO cpl VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET c=c+1 RETURNING c').bind(k,h+1).first();if(r.c===1&&Math.random()<.05)await db.prepare('DELETE FROM cpl WHERE exp<?').bind(h).run();if(r.c>max)mal('Demasiado seguido. Prueba dentro de un rato.',429)};
// la ficha de copas; si el número de socio cambió de dueño, empieza de cero. Cierra la temporada pasada y los partidos abandonados
export async function ficha(db,y){let f=await db.prepare('SELECT * FROM cp WHERE n=?').bind(y.n).first();if(f&&f.kh!==y.kh){await db.batch(['cp','cpt','cpm','cps','ol'].map(t=>db.prepare(`DELETE FROM ${t} WHERE n=?`).bind(y.n)));f=null}
 const S=PROG.tempo(Date.now()).i,d=hoy();if(!f){await db.prepare('INSERT OR IGNORE INTO cp(n,kh,sea,dia,at) VALUES(?,?,?,?,?)').bind(y.n,y.kh,S,d,seg()).run();f=await db.prepare('SELECT * FROM cp WHERE n=?').bind(y.n).first()}
 if(f.sea!==S){await db.batch([db.prepare('INSERT OR IGNORE INTO cps SELECT n,sea,spts,cop FROM cp WHERE n=? AND sea=?').bind(y.n,f.sea),db.prepare('UPDATE cp SET sea=?,spts=0 WHERE n=? AND sea=?').bind(S,y.n,f.sea)]);f.sea=S;f.spts=0}
 if(f.dia!==d){await db.prepare('UPDATE cp SET dia=?,dpj=0,dlad=0,dab=0 WHERE n=? AND dia IS NOT ?').bind(d,y.n,d).run();f.dia=d;f.dpj=f.dlad=f.dab=0}return f}
export const sale=f=>({cop:f.cop,cmx:f.cmx,ar:f.ar,pj:f.pj,v:f.v,spts:f.spts,sea:f.sea,lad:f.lad,pue:f.pue});
// partidos empezados y nunca acabados: pasado un día cuentan como derrota. El primero de cada día se perdona (se va la conexión, llaman por teléfono)
export async function abandonos(db,f){const l=(await db.prepare('SELECT id,a FROM cpt WHERE n=? AND st=0 AND ini<?').bind(f.n,seg()-86400).all()).results;for(const t of l){const r=await db.prepare('UPDATE cpt SET st=3 WHERE id=? AND st=0').bind(t.id).run();if(!r.meta.changes)continue;f.dab++;if(f.dab>1){const q=PROG.partido(f,-1,PROG.fuerzaBot(t.a));Object.assign(f,{cop:q.cop,ar:q.ar,esc:q.esc,spts:Math.max(0,f.spts+q.d)})}}if(l.length)await db.prepare('UPDATE cp SET dab=?,cop=?,ar=?,esc=?,spts=? WHERE n=?').bind(f.dab,f.cop,f.ar,f.esc,f.spts,f.n).run()}
export const EV=/^(ini|fin|aba|rev|tut|pri|err|lento|obj|asc|lab|(ar|pj|po|eq|dur|ses|niv|onl)[-:][a-z0-9-]{1,14})$/;