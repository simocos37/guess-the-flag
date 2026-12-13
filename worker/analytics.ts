const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validId=(v:unknown):v is string=>typeof v==='string'&&UUID.test(v);
const DAY=86400000;
function coarseDevice(ua:string){return /webOS|SmartTV|SMART-TV|Tizen|HbbTV/i.test(ua)?'tv':/iPad|tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))?'tablet':/Mobile|Android|iPhone/i.test(ua)?'mobile':ua?'desktop':'unknown'}
export async function collectAnalytics(request:Request,db:D1Database|undefined):Promise<Response>{
 if(!db)return new Response(null,{status:503});
 let data:Record<string,unknown>;try{const raw=await request.text();if(raw.length>1024)return new Response(null,{status:413});data=JSON.parse(raw);if(!data||typeof data!=='object')return new Response(null,{status:400})}catch{return new Response(null,{status:400})}
 const now=Date.now(),day=new Date(now).toISOString().slice(0,10),cutoff=now-90*DAY;
 const oldDay=new Date(cutoff).toISOString().slice(0,10);
 const region=request.cf?.country;const country=typeof region==='string'&&/^[A-Z]{2}$/.test(region)?region:'XX';
 try{
  if(data.event==='forget'&&validId(data.visitor)){await db.prepare('DELETE FROM visits WHERE visitor_id=?').bind(data.visitor).run();return new Response(null,{status:204})}
  if(data.event==='page_open'){
   if(Object.keys(data).length!==1)return new Response(null,{status:400});
   const device=coarseDevice(request.headers.get('User-Agent')??'');
   await db.batch([db.prepare('INSERT INTO page_opens(day,country,device,total) VALUES (?,?,?,1) ON CONFLICT(day,country,device) DO UPDATE SET total=total+1').bind(day,country,device),
    db.prepare('DELETE FROM page_opens WHERE day<?').bind(oldDay),db.prepare('DELETE FROM visits WHERE day<?').bind(oldDay),db.prepare('DELETE FROM games WHERE started_at<?').bind(cutoff)]);
   return new Response(null,{status:204});
  }
  if(data.event==='visit'){
   if(!validId(data.visitor)||!['desktop','mobile','tablet','tv'].includes(String(data.device)))return new Response(null,{status:400});
   await db.batch([db.prepare('INSERT OR IGNORE INTO visits(visitor_id,day,country,device) VALUES (?,?,?,?)').bind(data.visitor,day,country,data.device),
    db.prepare('DELETE FROM visits WHERE day<?').bind(oldDay),db.prepare('DELETE FROM games WHERE started_at<?').bind(cutoff)]);
   return new Response(null,{status:204});
  }
  if(data.event==='game_start'||data.event==='game_complete'){
   const {matchId,startedAt,mode,format,length,completedAt}=data;
   if(!validId(matchId)||typeof startedAt!=='number'||!Number.isSafeInteger(startedAt)||startedAt<now-DAY||startedAt>now+60000||!['solo','couch','online','tv'].includes(String(mode))||!['choice','text'].includes(String(format))||typeof length!=='number'||![5,10,20].includes(length))return new Response(null,{status:400});
   let finish:number|null=null,duration:number|null=null;
   if(data.event==='game_complete'){
    if(typeof completedAt!=='number'||!Number.isSafeInteger(completedAt)||completedAt<startedAt||completedAt>now+60000||completedAt-startedAt>DAY)return new Response(null,{status:400});
    finish=completedAt;duration=completedAt-startedAt;
   }
   await db.prepare('INSERT INTO games(match_id,started_at,mode,format,length,completed_at,duration_ms) VALUES (?,?,?,?,?,?,?) ON CONFLICT(match_id) DO UPDATE SET completed_at=COALESCE(games.completed_at,excluded.completed_at),duration_ms=COALESCE(games.duration_ms,excluded.duration_ms) WHERE games.started_at=excluded.started_at AND games.mode=excluded.mode AND games.format=excluded.format AND games.length=excluded.length').bind(matchId,startedAt,mode,format,length,finish,duration).run();
   return new Response(null,{status:204});
  }
  return new Response(null,{status:400});
 }catch{return new Response(null,{status:503})}
}
