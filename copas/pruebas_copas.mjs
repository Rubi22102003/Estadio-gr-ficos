// El servidor de copas de verdad (workerd) con una base de datos vacía: billetes, repeticiones, trampas, tablas, ladrillos y cambio de temporada
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
let mal=0;const ok=(n,v,x='')=>{console.log(v?'bien ':'FALLO',n,x);if(!v)mal++};
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:readFileSync('copas/sale.js','utf8'),compatibilityDate:'2025-09-01',d1Databases:['DB']}));const db=await mf.getD1Database('DB');
await db.batch([db.prepare('CREATE TABLE members(n INTEGER PRIMARY KEY,usr TEXT,kh TEXT)'),db.prepare('CREATE TABLE ses(h TEXT PRIMARY KEY,g TEXT,mail TEXT,exp INTEGER)')]);
const SID={1:'A'.repeat(32),2:'B'.repeat(32),3:'C'.repeat(32)};for(const n of [1,2,3]){await db.prepare('INSERT INTO members VALUES(?,?,?)').bind(n,'u'+n,'k'+n).run();await db.prepare('INSERT INTO ses VALUES(?,?,?,?)').bind(createHash('sha256').update(SID[n]).digest('hex'),'k'+n,'',4e9).run()}
const f=async(n,p,b,h={})=>{const r=await mf.dispatchFetch('https://x.es/copas'+p,{method:b?'POST':'GET',headers:{...(n?{cookie:'sid='+SID[n]}:{}),...(b?{'content-type':'application/json',origin:'https://x.es'}:{}),...h},body:b?JSON.stringify(b):undefined});return{s:r.status,j:await r.json()}};
const viejo=(id,s=200)=>db.prepare('UPDATE cpt SET ini=ini-? WHERE id=?').bind(s,id).run();
ok('sin cuenta no hay copas',(await f(0,'/yo')).s===401);ok('ficha nueva a cero',(await f(1,'/yo')).j.cop===0);
let t=(await f(1,'/empieza',{a:0})).j.t;ok('acabar al instante no vale',(await f(1,'/acaba',{t,a:5,b:0})).s===422);await viejo(t);
ok('el billete de otro no vale',(await f(2,'/acaba',{t,a:1,b:0})).s===404);ok('marcador imposible',(await f(1,'/acaba',{t,a:25,b:25})).s===422);
let r=(await f(1,'/acaba',{t,a:2,b:1})).j;ok('ganar da copas y ladrillos',r.d>=20&&r.d<=30&&r.yo.lad===3,JSON.stringify(r));
let r2=(await f(1,'/acaba',{t,a:2,b:1})).j;ok('repetir el envío no suma otra vez',r2.rep===1&&r2.yo.cop===r.yo.cop&&r2.d===r.d);
t=(await f(1,'/empieza',{a:0})).j.t;await viejo(t);const l=await Promise.all([1,2,3,4].map(()=>f(1,'/acaba',{t,a:1,b:0})));const y=(await f(1,'/yo')).j;ok('cuatro envíos a la vez cuentan uno',y.pj===2&&y.cop<=60,JSON.stringify(y));
t=(await f(1,'/empieza',{a:0})).j.t;const c0=y.cop;r=(await f(1,'/acaba',{t,a:0,b:0,ab:1})).j;ok('abandonar cuesta copas',r.yo.cop<c0&&r.lad===0,c0+' a '+r.yo.cop);
ok('otra web no puede mandar',(await f(1,'/empieza',{a:0},{origin:'https://malo.es'})).s===403);ok('arena inventada',(await f(1,'/empieza',{a:12})).s===400);
await db.prepare('UPDATE cp SET cop=295,cmx=295,ar=0 WHERE n=1').run();t=(await f(1,'/empieza',{a:0})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:2,b:0})).j;ok('sube de arena y da diez ladrillos más',r.sube===1&&r.lad===13&&r.yo.ar===1,JSON.stringify(r));
for(let i=0;i<3;i++){await db.prepare('UPDATE cp SET cop=302 WHERE n=1').run();t=(await f(1,'/empieza',{a:1})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:0,b:2})).j;ok(`escudo ${i+1} de 3: no baja de 300`,r.yo.cop===300)}
await db.prepare('UPDATE cp SET cop=302 WHERE n=1').run();t=(await f(1,'/empieza',{a:1})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:0,b:2})).j;ok('sin escudo sí baja, pero sigue en su arena',r.yo.cop<300&&r.yo.ar===1,r.yo.cop+'');
await db.prepare('UPDATE cp SET cop=245 WHERE n=1').run();t=(await f(1,'/empieza',{a:1})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:0,b:2})).j;ok('si cae 60 por debajo, vuelve a la anterior; el récord se queda',r.yo.ar===0&&r.yo.cmx>300,JSON.stringify(r.yo));
await db.prepare('UPDATE cp SET cop=2600,cmx=2600,ar=5 WHERE n=1').run();t=(await f(1,'/empieza',{a:0})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:9,b:0})).j;ok('bots fáciles: la mitad',r.d<=12,r.d+'');
await db.prepare('UPDATE cp SET cop=7490,cmx=7490,ar=9 WHERE n=1').run();t=(await f(1,'/empieza',{a:9})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:9,b:0})).j;ok('tope contra bots',r.yo.cop===7500);
// ladrillos
const la=(await f(1,'/yo')).j.lad;const ps=await Promise.all([1,2,3].map(()=>f(1,'/pon',{c:5,id:'mismo12345'})));const d=(await f(1,'/yo')).j;ok('poner 5 tres veces a la vez pone 5',d.pue===5&&d.lad===la-5,JSON.stringify([la,d.lad,d.pue]));ok('no se ponen los que no hay',(await f(1,'/pon',{c:400,id:'otro123456'})).j.ok===0);ok('el muro cuenta gente de verdad',(await f(0,'/muro')).j.g===1&&(await f(0,'/muro')).j.t===5);
// tope diario de ladrillos
await db.prepare('UPDATE cp SET dlad=39 WHERE n=1').run();t=(await f(1,'/empieza',{a:9})).j.t;await viejo(t);r=(await f(1,'/acaba',{t,a:2,b:0})).j;ok('tope de ladrillos al día',r.lad===1);
// tablas
t=(await f(2,'/empieza',{a:0})).j.t;await viejo(t);await f(2,'/acaba',{t,a:1,b:0});const T=(await f(2,'/tabla?k=cop')).j;ok('tabla en orden y con mi puesto',T.l[0][1]==='u1'&&T.yo.p===2&&T.l[1][3]===1,JSON.stringify(T));for(const k of ['cmx','sea','v','lad'])ok('tabla '+k,(await f(0,'/tabla?k='+k)).s===200);ok('tabla inventada',(await f(0,'/tabla?k=mr')).s===400);ok('quien no ha jugado no sale',!T.l.some(x=>x[1]==='u3'));
// temporada
await db.prepare('UPDATE cp SET sea=-1,spts=222 WHERE n=1').run();const q=(await f(1,'/yo')).j;ok('al cambiar de temporada se guarda la anterior y las copas siguen',q.spts===0&&q.cop===7500&&q.h[0].pts===222,JSON.stringify(q.h));
// abandonos viejos
for(let i=0;i<2;i++){t=(await f(2,'/empieza',{a:0})).j.t;await viejo(t,90000)}await db.prepare('UPDATE cp SET cop=200,esc=0 WHERE n=2').run();await f(2,'/empieza',{a:0});const a=(await f(2,'/yo')).j;ok('dos partidos dejados a medias: uno se perdona, otro cuenta',a.cop===180||a.cop>=175&&a.cop<=185,a.cop+'');
// dueño nuevo del número
await db.prepare("UPDATE members SET kh='k9' WHERE n=1").run();await db.prepare("UPDATE ses SET g='k9' WHERE g='k1'").run();ok('cuenta nueva con el mismo número: a cero',(await f(1,'/yo')).j.cop===0);
// uso
await f(0,'/ev',{k:{ini:1,'ar-0':2,'correo@x':5,'pj-ninja':3}});const ev=(await db.prepare('SELECT k,c FROM cpu ORDER BY k').all()).results;ok('datos de uso: solo claves permitidas',ev.length===3,JSON.stringify(ev));
await mf.dispose();console.log(mal?mal+' fallos':'todo bien');process.exit(mal?1:0);
