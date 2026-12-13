import { collectAnalytics } from './analytics';
import { DurableObject } from 'cloudflare:workers';
import { countries, resolveCountry } from '../src/countries';
import { generateSolo, ROUND_MS } from '../src/game';
import type { Length, Question } from '../src/game';
type Format='choice'|'text';
type Player={id:string;name:string;avatar:string;ready:boolean;score:number};
type Pick={code:string|null;elapsed:number};
type RoomState={matchId?:string;startedAt?:number;completedAt?:number;code:string;displayToken?:string;players:Player[];length:Length;format:Format;phase:'lobby'|'round'|'reveal'|'finished';questions:Question[];index:number;deadline:number;picks:Record<string,Pick>;history:{code:string;options:string[];picks:Record<string,Pick>}[];expires:number};
type Env={ROOMS:DurableObjectNamespace<Room>;ANALYTICS?:D1Database};
const TTL=30*60_000, REVEAL=3500;
const avatars=['🦊','🐸','🦁','🐙','🐧','🦖','👽','🐨','🤠','🐝','🦥','🐲'];
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%alphabet.length]).join('');
const json=(data:unknown,status=200)=>Response.json(data,{status});
const validOrigin=(origin:string|null)=>origin==='https://simocos37.github.io'||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin??'');
const profile=(data:any)=>({name:typeof data?.name==='string'?data.name.trim().slice(0,20)||'Player':'Player',avatar:avatars.includes(data?.avatar)?data.avatar:'🦊'});
export default {async fetch(request:Request,env:Env){
 const u=new URL(request.url),origin=request.headers.get('Origin');
 if(u.pathname==='/health'&&request.method==='GET')return new Response('ok');
 if(!validOrigin(origin))return json({error:'Origin not allowed'},403);
 const cors={'Access-Control-Allow-Origin':origin!,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 
 let response:Response;
 if(request.method==='POST'&&u.pathname==='/analytics'){response=await collectAnalytics(request,env.ANALYTICS)}else if(request.method==='POST'&&u.pathname==='/rooms'){
  const raw=await request.text();if(raw.length>1024)return json({error:'Request too large'},413);
  let code:string;let attempt=0;
  do{code=randomCode();response=await env.ROOMS.getByName(code).fetch(new Request('https://room/create',{method:'POST',body:raw,headers:{'Content-Type':'application/json','X-Room-Code':code}}));}while(response.status===409&&++attempt<3);
 }else{
  const match=u.pathname.match(/^\/rooms\/([A-HJ-NP-Z2-9]{8})\/(join|socket)$/);
  if(!match)return json({error:'Not found'},404);
  if(match[2]==='socket'&&request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);
  if(match[2]==='join'&&request.method!=='POST')return json({error:'Method not allowed'},405);
  response=await env.ROOMS.getByName(match[1]).fetch(request);
  if(response.status===101)return response;
 }
 const result=new Response(response.body,response);for(const [k,v] of Object.entries(cors))result.headers.set(k,v);return result;
}};
export class Room extends DurableObject<Env>{
 private state:RoomState|undefined;
 constructor(ctx:DurableObjectState,env:Env){super(ctx,env);ctx.blockConcurrencyWhile(async()=>{this.state=await ctx.storage.get<RoomState>('room')})}
 private async commit(){if(!this.state)return;await this.ctx.storage.put('room',this.state);await this.ctx.storage.setAlarm(Math.min(this.state.expires,this.state.deadline||Infinity));this.broadcast()}
 private snapshot(id:string){
  const s=this.state!,q=s.questions[s.index];const reveal=s.phase==='reveal'||s.phase==='finished';
  return {type:'state',code:s.code,tvMode:!!s.displayToken,matchId:s.matchId,startedAt:s.startedAt,completedAt:s.completedAt,you:s.players.findIndex(p=>p.id===id),players:s.players.map((p,i)=>({name:p.name,avatar:p.avatar,ready:p.ready,score:p.score,answered:!!s.picks[p.id],online:this.ctx.getWebSockets(p.id).length>0})),length:s.length,format:s.format,phase:s.phase,index:s.index,deadline:s.deadline,serverNow:Date.now(),question:q?{code:q.country.code,options:s.format==='choice'?q.options.map(c=>c.code):[],level:q.country.level}:null,yourPick:s.picks[id]??null,round:reveal&&q?{correct:q.country.code,picks:s.players.map(p=>s.picks[p.id]??null)}:null,history:s.phase==='finished'?s.history.map(h=>({code:h.code,options:h.options,picks:s.players.map(p=>h.picks[p.id]??null)})):[]};
 }
 private broadcast(){for(const ws of this.ctx.getWebSockets()){const id=ws.deserializeAttachment() as string;if(!this.state||(id!==this.state.displayToken&&!this.state.players.some(p=>p.id===id)))continue;try{ws.send(JSON.stringify(this.snapshot(id)))}catch{}}}
 private async progress(){const s=this.state;if(!s)return;const now=Date.now();if(now>=s.expires){for(const ws of this.ctx.getWebSockets())try{ws.close(1000,'Room expired')}catch{};this.state=undefined;await this.ctx.storage.deleteAll();await this.ctx.storage.deleteAlarm();return}
 if(s.phase==='round'&&(now>=s.deadline||s.players.every(p=>s.picks[p.id]))){const q=s.questions[s.index];for(const p of s.players){s.picks[p.id]??={code:null,elapsed:ROUND_MS};if(s.picks[p.id].code===q.country.code)p.score++}s.history.push({code:q.country.code,options:q.options.map(c=>c.code),picks:{...s.picks}});s.phase='reveal';s.deadline=now+REVEAL;await this.commit()}
 else if(s.phase==='reveal'&&now>=s.deadline){if(s.index+1>=s.length){s.phase='finished';s.completedAt=now;s.deadline=0}else{s.index++;s.picks={};s.phase='round';s.deadline=now+ROUND_MS}await this.commit()}
 }
 async alarm(){await this.progress();if(this.state)await this.ctx.storage.setAlarm(Math.min(this.state.expires,this.state.deadline||Infinity))}
 async fetch(request:Request){
  await this.progress();const u=new URL(request.url);
  if(u.pathname==='/create'){
   if(this.state)return json({error:'Collision'},409);
   let data:any;try{data=await request.json()}catch{return json({error:'Invalid request'},400)}
   const length=data?.length;if(![5,10,20].includes(length)||!['choice','text'].includes(data?.format))return json({error:'Invalid settings'},400);
   const id=crypto.randomUUID(),display=data.display===true;this.state={code:request.headers.get('X-Room-Code')!,displayToken:display?id:undefined,players:display?[]:[{id,...profile(data),ready:false,score:0}],length,format:data.format,phase:'lobby',questions:[],index:0,deadline:0,picks:{},history:[],expires:Date.now()+TTL};await this.commit();return json({code:this.state.code,token:id},201);
  }
  const s=this.state;if(!s)return json({error:'Room not found or expired'},404);
  if(u.pathname.endsWith('/join')){
   if(s.phase!=='lobby'||s.players.length>=4)return json({error:'Room is full or already started'},409);
   const raw=await request.text();if(raw.length>1024)return json({error:'Request too large'},413);let data:any;try{data=JSON.parse(raw)}catch{return json({error:'Invalid request'},400)}
   if(s!==this.state||s.phase!=='lobby'||s.players.length>=4)return json({error:'Room is full or already started'},409);
   const id=crypto.randomUUID();s.players.push({id,...profile(data),ready:false,score:0});await this.commit();return json({code:s.code,token:id});
  }
  const token=u.searchParams.get('token')??'';if(!token||(token!==s.displayToken&&!s.players.some(p=>p.id===token)))return json({error:'Invalid session'},401);
  for(const old of this.ctx.getWebSockets(token))try{old.close(1000,'Reconnected')}catch{}
  const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1],[token]);pair[1].serializeAttachment(token);this.broadcast();return new Response(null,{status:101,webSocket:pair[0]});
 }
 async webSocketMessage(ws:WebSocket,message:string|ArrayBuffer){
  if(typeof message!=='string'||message.length>1024)return;
  await this.progress();const s=this.state;if(!s)return;const id=ws.deserializeAttachment() as string,p=s.players.find(x=>x.id===id);if(!p)return;
  let m:any;try{m=JSON.parse(message)}catch{return}
  if(m.type==='ready'&&s.phase==='lobby'){p.ready=!!m.ready;await this.commit();return}
  if(m.type==='start'&&id===s.players[0].id&&s.phase==='lobby'&&s.players.length>=2&&s.players.length<=4&&s.players.every(p=>p.ready&&this.ctx.getWebSockets(p.id).length>0)){s.questions=generateSolo(countries,s.length)[0];s.phase='round';s.matchId=crypto.randomUUID();s.startedAt=Date.now();s.completedAt=undefined;s.deadline=s.startedAt+ROUND_MS;await this.commit();return}
  if(m.type==='answer'&&s.phase==='round'&&m.index===s.index&&!s.picks[id]&&Date.now()<s.deadline){const q=s.questions[s.index];const code=s.format==='text'?(typeof m.value==='string'?resolveCountry(m.value.slice(0,100))?.code??null:null):q.options.some(c=>c.code===m.value)?m.value:null;s.picks[id]={code,elapsed:Math.max(0,ROUND_MS-(s.deadline-Date.now()))};await this.commit();await this.progress();return}
  if(m.type==='rematch'&&id===s.players[0].id&&s.phase==='finished'){s.phase='lobby';s.matchId=undefined;s.startedAt=undefined;s.completedAt=undefined;s.players.forEach(p=>{p.ready=false;p.score=0});s.questions=[];s.history=[];s.picks={};s.index=0;s.deadline=0;s.expires=Date.now()+TTL;await this.commit()}
 }
 webSocketClose(){this.broadcast()}
 webSocketError(){this.broadcast()}
}
