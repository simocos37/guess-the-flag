// First-party aggregate measurement by default; browser IDs only with explicit opt-in.
export type GameMode='solo'|'couch'|'online'|'tv';
export type AnswerFormat='choice'|'text';
const PREF='gtf-analytics-preference', VISITOR='gtf-analytics-browser';
let memoryPreference:boolean|null=null;
let memoryId:string|null=null;
let apiPromise:Promise<string>|null=null;
const sent=new Set<string>();
export function analyticsPreference():boolean|null{try{const p=localStorage.getItem(PREF);return p==='yes'?true:p==='no'?false:p==='basic'?null:memoryPreference}catch{return memoryPreference}}
export function randomMatchId():string{try{if(typeof crypto.randomUUID==='function')return crypto.randomUUID();const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}catch{return ''}}
function visitorId(){if(!analyticsPreference())return null;try{const existing=localStorage.getItem(VISITOR);if(existing)return existing;const id=randomMatchId();if(id)localStorage.setItem(VISITOR,id);return id||null}catch{return memoryId??=(randomMatchId()||null)}}
function device(){const ua=navigator.userAgent;return /webOS|SmartTV|SMART-TV|Tizen|HbbTV/i.test(ua)?'tv':/iPad|tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1)?'tablet':/Mobile|Android|iPhone/i.test(ua)?'mobile':'desktop'}
async function endpoint(){if(!apiPromise)apiPromise=fetch(import.meta.env.BASE_URL+'online-config.json',{cache:'no-store'}).then(r=>r.json()).then(c=>{const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);const api=(import.meta.env.VITE_ONLINE_API||(local?'http://127.0.0.1:8787':c.api)||'').replace(/\/$/,'');return /^https:\/\//.test(api)||/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(api)?api+'/analytics':''}).catch(()=>{apiPromise=null;return ''});return apiPromise}
type Policy='basic'|'extra'|'forget';
function permitted(policy:Policy){const p=analyticsPreference();return policy==='forget'||(policy==='extra'?p===true:p!==false)}
async function post(payload:Record<string,unknown>,policy:Policy='basic'){try{const url=await endpoint();if(!url||!permitted(policy))return false;const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'});return r.ok}catch{return false}}
function once(key:string,payload:Record<string,unknown>,policy:Policy='basic'){if(!permitted(policy)||sent.has(key))return;sent.add(key);void post(payload,policy).then(ok=>{if(!ok)sent.delete(key)})}
export function trackVisit(){if(!permitted('basic'))return;once('page_open',{event:'page_open'});const id=visitorId();if(id)once('visit:'+new Date().toISOString().slice(0,10),{event:'visit',visitor:id,device:device()},'extra')}
export function setAnalyticsPreference(allow:boolean|null){const prior=allow===true?null:visitorId();memoryPreference=allow;try{localStorage.setItem(PREF,allow===true?'yes':allow===false?'no':'basic');if(allow!==true)localStorage.removeItem(VISITOR)}catch{}if(allow!==true){memoryId=null;for(const key of sent)if(key.startsWith('visit:'))sent.delete(key);if(prior)void post({event:'forget',visitor:prior},'forget')}if(allow!==false)trackVisit()}
export function trackMatch(matchId:string,startedAt:number,mode:GameMode,format:AnswerFormat,length:number,completedAt?:number){if(!permitted('basic')||!matchId)return;trackVisit();const event=completedAt===undefined?'game_start':'game_complete';once(event+':'+matchId,{event,matchId,startedAt,mode,format,length,...(completedAt===undefined?{}:{completedAt})})}
