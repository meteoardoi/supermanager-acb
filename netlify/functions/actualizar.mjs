import ExcelJS from 'exceljs';
import { timingSafeEqual } from 'node:crypto';

const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const equal=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y)};
function parseSheet(sheet){
 if(!sheet)throw Error('Falta la pestaña Puntuación o BrokerBasket.');
 let head=0,cols=[];
 sheet.eachRow((row,n)=>{if(head)return;const vals=row.values;if(String(vals[1]||'').trim().toLowerCase()==='usuario'&&String(vals[2]||'').trim().toLowerCase()==='equipo'){
  head=n;for(let i=1;i<=row.cellCount;i++){const m=/^J\s*(\d+)$/i.exec(String(vals[i]??'').trim());if(m){let j=+m[1];if(j>=1&&j<=34)cols.push([i,j]);}}
 }});
 if(!head||!cols.length)throw Error(`La pestaña ${sheet.name} necesita Usuario, Equipo y columnas J1...J34.`);
 cols.sort((a,b)=>a[1]-b[1]);if(new Set(cols.map(x=>x[1])).size!==cols.length)throw Error(`Hay jornadas duplicadas en ${sheet.name}.`);
 const players=[],seen=new Set();
 for(let r=head+1;r<=sheet.rowCount;r++){
  const row=sheet.getRow(r);const user=String(row.getCell(1).text||'').trim(),team=String(row.getCell(2).text||'').trim();
  if(!user&&!team)continue;if(!user||!team)throw Error(`Usuario o equipo vacío en ${sheet.name}, fila ${r}.`);
  const key=user.toLocaleLowerCase('es');if(seen.has(key))throw Error(`Usuario repetido en ${sheet.name}: ${user}.`);seen.add(key);
  const scores={};for(const [i,j] of cols){let v=row.getCell(i).value;if(v&&typeof v==='object'&&'result'in v)v=v.result;
   if(v===null||v===undefined||v==='')scores[String(j)]=null;
   else if(typeof v==='number'&&Number.isFinite(v)&&v>=0)scores[String(j)]=Math.round(v*100)/100;
   else throw Error(`Valor no numérico o negativo en ${sheet.name}, fila ${r}, J${j}.`);
  }players.push({user,team,scores});
 }
 if(!players.length)throw Error(`No hay participantes en ${sheet.name}.`);
 return {rounds:cols.map(x=>x[1]),players};
}
function stats(x){const available=x.rounds.filter(j=>x.players.some(p=>typeof p.scores[j]==='number'));return {participants:x.players.length,lastRound:available.at(-1)||0,roundsWithData:available.length};}
async function github(method,url,token,body){const r=await fetch(url,{method,headers:{'Authorization':`Bearer ${token}`,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'ValgaManager-admin',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const text=await r.text();let result;try{result=JSON.parse(text)}catch{result={}};if(!r.ok)throw Error(`GitHub (${r.status}): ${result.message||'No se pudo actualizar el repositorio'}`);return result;}
export default async function(req){
 if(req.method!=='POST')return json({error:'Método no permitido.'},405);
 const {ADMIN_PASSWORD,GITHUB_TOKEN,GITHUB_OWNER,GITHUB_REPO,GITHUB_BRANCH='main'}=process.env;
 if(!ADMIN_PASSWORD||!GITHUB_TOKEN||!GITHUB_OWNER||!GITHUB_REPO)return json({error:'Falta configurar las variables de entorno en Netlify.'},503);
 if(!equal(req.headers.get('x-admin-password'),ADMIN_PASSWORD))return json({error:'Contraseña incorrecta.'},401);
 try{
  const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return json({error:'Origen no permitido.'},403);
  if(Number(req.headers.get('content-length')||0)>2500000)return json({error:'Archivo demasiado grande (máximo 2 MB).'},413);
  const payload=await req.json();if(!['preview','publish'].includes(payload.action)||typeof payload.file!=='string'||payload.file.length>2800000)throw Error('Solicitud o tamaño de archivo no válido.');
  const buf=Buffer.from(payload.file,'base64');if(buf.length>2000000||buf.length<100||buf[0]!==0x50||buf[1]!==0x4b)throw Error('Selecciona un archivo Excel .xlsx válido, de hasta 2 MB.');
  const book=new ExcelJS.Workbook();await book.xlsx.load(buf);
  const get=name=>book.worksheets.find(s=>s.name.trim().toLocaleLowerCase('es')===name.toLocaleLowerCase('es'));
  const scoring=parseSheet(get('Puntuación')),broker=parseSheet(get('BrokerBasket'));
  const a=new Set(scoring.players.map(p=>p.user.toLocaleLowerCase('es'))),b=new Set(broker.players.map(p=>p.user.toLocaleLowerCase('es')));
  if(a.size!==b.size||[...a].some(u=>!b.has(u)))throw Error('Los usuarios de Puntuación y BrokerBasket no coinciden. Comprueba las dos pestañas.');
  const result={maxRounds:34,scoring,broker},summary={scoring:stats(scoring),broker:stats(broker)};
  if(!summary.scoring.lastRound||!summary.broker.lastRound)throw Error('Ambas pestañas deben contener al menos una jornada con datos.');
  if(payload.action==='preview')return json({ok:true,summary});
  if(payload.confirm!==true)throw Error('Debes confirmar la publicación.');
  const path=`https://api.github.com/repos/${encodeURIComponent(GITHUB_OWNER)}/${encodeURIComponent(GITHUB_REPO)}/contents/public/data.json`;
  const query=`?ref=${encodeURIComponent(GITHUB_BRANCH)}`;
  const current=await github('GET',path+query,GITHUB_TOKEN);
  const content=Buffer.from(JSON.stringify(result,null,2)+'\n').toString('base64');
  const updated=await github('PUT',path,GITHUB_TOKEN,{message:`Actualizar liga: Puntuación J${summary.scoring.lastRound}, BrokerBasket J${summary.broker.lastRound}`,content,sha:current.sha,branch:GITHUB_BRANCH});
  return json({ok:true,summary,commit:updated.commit?.sha||null,message:'Datos guardados en GitHub. Netlify publicará automáticamente la actualización.'});
 }catch(e){console.error('ValgaManager upload:',e.message);return json({error:e.message||'No se pudo procesar el Excel.'},400)}
}
