<script lang="ts">
 import { onMount, onDestroy } from 'svelte';
 import QRCode from 'qrcode';
 import { countries,countryName } from './countries';
 import WorldMap from './WorldMap.svelte';
 import Podium from './Podium.svelte';
 import { trackMatch } from './analytics';
 import type { Country,Length } from './game';
 export let lang:'en'|'it'='en';
 export let name='Player';
 export let avatar='🦊';
 export let length:Length=10;
 export let format:'choice'|'text'='choice';
 export let onExit:()=>void;
 export let display=false;
 const storageKey=()=>display?'gtf-tv':'gtf-online';
 type Session={code:string;token:string};
 type Pick={code:string|null;elapsed:number};
 type Snapshot={type:'state';code:string;tvMode?:boolean;matchId?:string;startedAt?:number;completedAt?:number;you:number;players:{name:string;avatar:string;ready:boolean;score:number;answered:boolean;online:boolean}[];length:number;format:'choice'|'text';phase:'lobby'|'round'|'reveal'|'finished';index:number;deadline:number;serverNow:number;question:{code:string;options:string[];level:number}|null;yourPick:Pick|null;round:{correct:string;picks:(Pick|null)[]}|null;history:{code:string;options:string[];picks:(Pick|null)[]}[]};
 let playerName=name, playerAvatar=avatar, roomFormat=format, roomLength=length;
 let api='', loaded=false, error='', busy=false, roomCode='', session:Session|null=null, state:Snapshot|null=null, ws:WebSocket|null=null, connected=false, typed='', sent=false, chosenAnswer='', priorIndex=-1, priorPhase='', left=0, offset=0, qr='', invite='', copied=false, selected=-1, retry:ReturnType<typeof setTimeout>|undefined, timer:ReturnType<typeof setInterval>|undefined, disposed=false, attempts=0;
 function onlineEntries(s:Snapshot){return s.players.map((p,i)=>{let run=0,bestStreak=0,fastest:number|null=null,timeouts=0,expert=0;for(const h of s.history){const pick=h.picks[i];if(pick?.code===h.code){run++;bestStreak=Math.max(bestStreak,run);fastest=fastest===null?pick.elapsed:Math.min(fastest,pick.elapsed);if(find(h.code)?.level===3)expert++}else{run=0;if(!pick||pick.elapsed>=15000)timeouts++}}return {...p,bestStreak,fastest,timeouts,expert}})}
 function resultTitle(s:Snapshot,l:'en'|'it'){const top=Math.max(...s.players.map(p=>p.score));const winners=s.players.filter(p=>p.score===top);return winners.length!==1?tr('It’s a tie!','È un pareggio!',l):winners[0].name+' '+tr('wins!','vince!',l)}
 function fullscreen(){if(document.fullscreenElement){void document.exitFullscreen?.().catch(()=>{})}else{void document.documentElement.requestFullscreen?.().catch(()=>{})}}
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
 const find=(code:string|null|undefined)=>countries.find(c=>c.code===code)??null;
 const label=(code:string|null|undefined,l:'en'|'it')=>{const c=find(code);return c?countryName(c,l):tr('No answer','Nessuna risposta',l)};
 function store(s:Session|null){try{if(s)sessionStorage.setItem(storageKey(),JSON.stringify(s));else sessionStorage.removeItem(storageKey())}catch{}}
 function clear(){clearTimeout(retry);session=null;state=null;store(null);ws?.close();ws=null;connected=false;attempts=0;qr='';invite='';sent=false;chosenAnswer=''}
 function leave(){clear();const u=new URL(location.href);u.searchParams.delete('room');u.searchParams.delete('tv');history.replaceState(null,'',u);onExit()}
 async function load(){try{const config=await fetch(import.meta.env.BASE_URL+'online-config.json',{cache:'no-store'}).then(r=>r.json());api=(import.meta.env.VITE_ONLINE_API||config.api||'').replace(/\/$/,'');if(api&&!/^https:\/\//.test(api)&&!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(api))throw Error('Invalid online server');
 const code=new URL(location.href).searchParams.get('room');roomCode=(code??'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,8);
 const saved=JSON.parse(sessionStorage.getItem(storageKey())??'null') as Session|null;if(api&&saved&&(!roomCode||saved.code===roomCode)){session=saved;connect()}}catch{error='Could not load online configuration.'}finally{loaded=true}}
 async function enter(create:boolean){if(!api||busy)return;busy=true;error='';try{const path=create?'/rooms':'/rooms/'+roomCode+'/join';const r=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:playerName,avatar:playerAvatar,length:roomLength,format:roomFormat,display:create&&display})});const data=await r.json();if(!r.ok)throw Error(data.error||'Could not join');session=data;store(session);const u=new URL(location.href);u.searchParams.set('room',data.code);history.replaceState(null,'',u);connect()}catch(e){error=e instanceof Error?e.message:'Connection failed'}finally{busy=false}}
 function connect(){if(!session||disposed)return;clearTimeout(retry);ws?.close();const socket=new WebSocket(api.replace(/^http/,'ws')+'/rooms/'+session.code+'/socket?token='+encodeURIComponent(session.token));ws=socket;
 socket.onopen=()=>{if(ws!==socket)return;connected=true;attempts=0;error='';sent=false};
 socket.onmessage=e=>{if(ws!==socket)return;try{const next=JSON.parse(e.data) as Snapshot;if(next.type!=='state')return;if(display&&next.you!==-1){clear();error=tr('TV display requires the updated room server.','La modalità TV richiede il server aggiornato.',lang);return}offset=next.serverNow-Date.now();if(next.phase==='lobby')selected=-1;if(priorIndex!==next.index||priorPhase!==next.phase){typed='';sent=false;chosenAnswer='';priorIndex=next.index;priorPhase=next.phase}state=next;if(next.matchId&&next.startedAt&&next.phase!=='lobby'){trackMatch(next.matchId,next.startedAt,next.tvMode?'tv':'online',next.format,next.length);if(next.phase==='finished'&&next.completedAt)trackMatch(next.matchId,next.startedAt,next.tvMode?'tv':'online',next.format,next.length,next.completedAt)}left=Math.max(0,next.deadline-Date.now()-offset);if(next.phase==='lobby'&&!qr){const u=new URL(location.href);u.searchParams.delete('tv');u.searchParams.set('room',next.code);invite=u.href;QRCode.toDataURL(invite,{width:180,margin:1}).then(s=>qr=s).catch(()=>{})}}catch{}};
 socket.onclose=e=>{if(ws!==socket||disposed||!session)return;connected=false;if(e.reason==='Room expired'){clear();error='Room expired';return}if(++attempts>6){error='Room unavailable. Leave or retry.';return}retry=setTimeout(connect,Math.min(8000,500*2**attempts))};
 socket.onerror=()=>{if(ws===socket)connected=false};
 }
 function send(data:unknown){if(display||ws?.readyState!==WebSocket.OPEN)return false;ws.send(JSON.stringify(data));return true}
 function answer(value:string){if(display||!state||state.phase!=='round'||sent||state.yourPick||!connected||left<=0)return;sent=send({type:'answer',index:state.index,value});if(sent)chosenAnswer=value}
 function submit(e:SubmitEvent){e.preventDefault();if(typed.trim())answer(typed.trim())}
 async function copy(){try{await navigator.clipboard.writeText(invite);copied=true}catch{error=tr('Copy the invitation link manually.','Copia il link manualmente.',lang)}}
 onMount(()=>{void load();timer=setInterval(()=>{if(state)left=Math.max(0,state.deadline-Date.now()-offset)},80)});
 onDestroy(()=>{disposed=true;clearInterval(timer);clearTimeout(retry);ws?.close()});
 $: current=find(state?.question?.code);
 $: lockedChoice=state?.yourPick?.code??chosenAnswer;
 $: tvAnswerCorrect=!!state?.round&&state.yourPick?.code===state.round.correct;
 $: review=state?.history[selected];
 $: correct=find(review?.code);
 $: wrong=find(review?.picks[state?.you??0]?.code);
 $: if(state?.phase==='finished'&&selected<0)selected=0;
</script>
{#if display}
<section class="tv-shell">
 <div class="tv-heading"><div><p class="eyebrow">📺 {tr('TV PARTY MODE','MODALITÀ TV PARTY',lang)}</p><h1>{tr('Guess the Flag · TV','Guess the Flag · TV',lang)}</h1></div><div class="tv-tools">{#if typeof document.documentElement.requestFullscreen==='function'}<button class="secondary" onclick={fullscreen}>{tr('Full screen','Schermo intero',lang)}</button>{/if}<button class="text-button" onclick={leave}>{tr('Exit TV mode','Esci dalla modalità TV',lang)}</button></div></div>
 {#if !loaded}<p>{tr('Connecting…','Connessione…',lang)}</p>
 {:else if !api}<p>{tr('Online server unavailable.','Server online non disponibile.',lang)}</p>
 {:else if !state}
  <div class="card tv-setup center"><h2>{tr('One big screen. Everyone plays.','Un grande schermo. Tutti giocano.',lang)}</h2><p>{tr('Cast this screen from Chrome, mirror a spare phone, or open it on the TV. Scan the code with 2–4 phones. The first phone is the host.','Trasmetti questa schermata da Chrome, duplica lo schermo di un telefono libero oppure aprila sulla TV. Scansiona il codice con 2–4 telefoni. Il primo telefono è l’host.',lang)}</p>
  {#if session}<p>{tr('Reconnecting…','Riconnessione…',lang)}</p><button class="secondary" onclick={connect}>{tr('Retry','Riprova',lang)}</button><button class="text-button" onclick={clear}>{tr('Forget room','Dimentica stanza',lang)}</button>{:else}
  <div class="format-picker" role="group" aria-label={tr('Number of flags','Numero di bandiere',lang)}><span>{tr('NUMBER OF FLAGS','NUMERO DI BANDIERE',lang)}</span>{#each [5,10,20] as n}<button class:selected={roomLength===n} aria-pressed={roomLength===n} disabled={busy} onclick={()=>roomLength=n as Length}>{n}</button>{/each}</div>
  <div class="format-picker" role="group" aria-label={tr('TV answer style','Tipo di risposta TV',lang)}><span>{tr('ANSWER STYLE','TIPO DI RISPOSTA',lang)}</span><button class:selected={roomFormat==='choice'} aria-pressed={roomFormat==='choice'} disabled={busy} onclick={()=>roomFormat='choice'}>{tr('Multiple choice','Scelta multipla',lang)}</button><button class:selected={roomFormat==='text'} aria-pressed={roomFormat==='text'} disabled={busy} onclick={()=>roomFormat='text'}>{tr('Type it ✍️','Scrivila ✍️',lang)}</button></div>
  <button class="primary" disabled={busy} onclick={()=>enter(true)}>{tr('Create TV room','Crea stanza TV',lang)} →</button>{/if}</div>
 {:else}
  <div class="online-status" class:offline={!connected}>{connected?'● '+tr('Connected','Connesso',lang):'○ '+tr('Reconnecting…','Riconnessione…',lang)} · {state.code}</div>
  {#if state.phase==='lobby'}
   <div class="tv-lobby card"><div class="tv-invite center"><h2>{tr('Scan to play','Scansiona per giocare',lang)}</h2>{#if qr}<img class="tv-qr" src={qr} alt={tr('Scan to join room','Scansiona per entrare',lang)}/>{/if}<div class="room-code">{state.code}</div><p>{tr('Or enter the room code on your phone.','Oppure inserisci il codice sul telefono.',lang)}</p><input class="invite-link" readonly value={invite} aria-label={tr('Invitation link','Link di invito',lang)}/></div>
   <div class="tv-waiting"><h2>{state.players.length}/4 {tr('players joined','giocatori presenti',lang)}</h2><p>{state.length} {tr('flags','bandiere',lang)} · {state.format==='text'?tr('Typed answers','Risposte scritte',lang):tr('Multiple choice','Scelta multipla',lang)}</p><p>{tr('Everyone taps Ready on their phone. The first player starts the game.','Tutti toccano Pronto sul telefono. Il primo giocatore avvia la partita.',lang)}</p><div class="tv-player-list">{#each state.players as p,i}<div class="card"><span>{p.avatar}</span><b>{p.name}{i===0?' · '+tr('Host','Host',lang):''}</b><strong>{p.ready?'✓':'…'}</strong></div>{/each}</div></div></div>
  {:else if (state.phase==='round'||state.phase==='reveal')&&state.question&&current}
   <div class="timer"><span style:width={Math.min(100,left/(state.phase==='round'?15000:3500)*100)+'%'}></span></div><div class="timer-label"><span>{tr('FLAG','BANDIERA',lang)} {state.index+1}/{state.length}</span><b>{Math.ceil(left/1000)}s</b></div>
   <div class="tv-round card"><div class="tv-flag-stage"><span class={'tv-flag fi fi-'+current.code.toLowerCase()} role="img" aria-label={tr('Mystery flag','Bandiera misteriosa',lang)}></span><h2>{state.phase==='reveal'?label(state.round?.correct,lang):tr('Which country is this?','Di quale paese è questa bandiera?',lang)}</h2></div>
    {#if state.phase==='round'}
     {#if state.format==='choice'}<div class="tv-choices">{#each state.question.options as code,i}<div class="card"><span>{i+1}</span> {label(code,lang)}</div>{/each}</div>{:else}<p class="center">{tr('Type your answer on your phone.','Scrivi la risposta sul telefono.',lang)}</p>{/if}
    {/if}
   </div>
   <div class="tv-player-list tv-scoreboard">{#each state.players as p,i}<div class="card" class:tv-locked={state.phase==='round'&&p.answered} class:tv-correct={state.phase==='reveal'&&state.round?.picks[i]?.code===state.round?.correct} class:tv-wrong={state.phase==='reveal'&&state.round?.picks[i]?.code!==state.round?.correct}><span>{p.avatar}</span><b>{p.name}</b><strong>{p.score}</strong><small class="tv-player-feedback">{state.phase==='reveal'?(state.round?.picks[i]?.code===state.round?.correct?'✓ ': '× ')+(state.round?.picks[i]&&!state.round.picks[i]?.code?tr('Unrecognized answer','Risposta non riconosciuta',lang):label(state.round?.picks[i]?.code,lang)):p.answered?'✓ '+tr('Locked in','Risposta data',lang):tr('Thinking…','Sta pensando…',lang)}</small></div>{/each}</div>
  {:else if state.phase==='finished'}
   <div class="center result-hero"><div class="trophy">🏆</div><h1>{resultTitle(state,lang)}</h1><p>{tr('The host can start a rematch on their phone.','L’host può avviare la rivincita dal telefono.',lang)}</p></div><Podium {lang} length={state.length} entries={onlineEntries(state)}/>
  {/if}
 {/if}
 {#if error}<p class="bad" role="alert">{error}</p>{/if}
</section>
{:else}
<section class="online-shell">
 <div class="section-title"><span>🌐</span><h2>{state?.tvMode?tr('TV Party · Controller','TV Party · Controller',lang):tr('Online Duel','Duello online',lang)}</h2><button class="text-button" onclick={leave}>{tr('Leave','Esci',lang)}</button></div>
 {#if !loaded}<p>{tr('Connecting to planet Earth…','Connessione al pianeta Terra…',lang)}</p>
 {:else if !api}<div class="card ready center"><h2>{tr('The online arena is not open yet.','L’arena online non è ancora aperta.',lang)}</h2><p>{tr('The room server must be activated. Solo and couch duels still work.','Il server delle stanze deve essere attivato. Le modalità locali funzionano.',lang)}</p><button class="primary" onclick={leave}>{tr('Back to setup','Torna alla preparazione',lang)}</button></div>
 {:else if !state}
 <div class="card online-card"><p class="eyebrow">{tr('UP TO FOUR PHONES. ONE PLANET.','FINO A QUATTRO TELEFONI. UN PIANETA.',lang)}</p><h1>{tr('Challenge accepted?','Sfida accettata?',lang)}</h1><p>{playerAvatar} · {length} {tr('flags','bandiere',lang)}</p><label for="online-name">{tr('Your name','Il tuo nome',lang)}</label><input id="online-name" class="invite-link" maxlength="20" bind:value={playerName}/><div class="avatar-picker">{#each ['🦊','🐸','🦁','🐙','🐧','🦖','👽','🐨','🤠','🐝','🦥','🐲'] as a}<button aria-label={'Avatar '+a} aria-pressed={playerAvatar===a} class:selected={playerAvatar===a} onclick={()=>playerAvatar=a}>{a}</button>{/each}</div>
 {#if session}<p>{tr('Reconnecting…','Riconnessione…',lang)}</p><button class="secondary" onclick={connect}>{tr('Retry','Riprova',lang)}</button><button class="text-button" onclick={clear}>{tr('Forget room','Dimentica stanza',lang)}</button>{:else}
 <div class="format-picker" role="group" aria-label={tr('Answer style for new room','Tipo di risposta per la nuova stanza',lang)}><span>{tr('NEW ROOM · ANSWER STYLE','NUOVA STANZA · TIPO DI RISPOSTA',lang)}</span><button class:selected={roomFormat==='choice'} aria-pressed={roomFormat==='choice'} disabled={busy} onclick={()=>roomFormat='choice'}>{tr('Multiple choice','Scelta multipla',lang)}</button><button class:selected={roomFormat==='text'} aria-pressed={roomFormat==='text'} disabled={busy} onclick={()=>roomFormat='text'}>{tr('Type it ✍️','Scrivila ✍️',lang)}</button></div>
 <button class="primary" disabled={busy} onclick={()=>enter(true)}>{tr('Create private room','Crea stanza privata',lang)} →</button><div class="join-row"><input aria-label={tr('Room code','Codice stanza',lang)} maxlength="8" placeholder="ABCD2345" value={roomCode} oninput={e=>roomCode=e.currentTarget.value.toUpperCase().replace(/[^A-Z2-9]/g,'')}/><button class="secondary" disabled={busy||roomCode.length!==8} onclick={()=>enter(false)}>{tr('Join room','Entra',lang)}</button></div>{/if}</div>
 {:else}
 <div class="online-status" class:offline={!connected}>{connected?'● '+tr('Connected','Connesso',lang):'○ '+tr('Reconnecting…','Riconnessione…',lang)} · {state.code}</div>
 <div class="online-rivals">{#each state.players as p,i}<div class="card"><span>{p.avatar}</span><b>{p.name}{i===state.you?' ('+tr('you','tu',lang)+')':''}</b><strong>{state.phase==='lobby'?(p.ready?'✓':'…'):p.score}</strong><small>{!p.online?tr('Offline','Offline',lang):state.phase==='round'&&p.answered?tr('Locked in','Risposta data',lang):''}</small></div>{/each}</div>
 {#if state.phase==='lobby'}<div class="card online-card center"><h2>{tr('Invite your rivals','Invita i tuoi rivali',lang)}</h2><div class="room-code">{state.code}</div><p class="room-capacity">{state.players.length}/4 {tr("players joined · start with 2–4","giocatori · inizia con 2–4",lang)}</p>{#if qr}<img class="qr-code" src={qr} alt={tr('Scan to join room','Scansiona per entrare',lang)}/>{/if}<input class="invite-link" readonly value={invite} aria-label={tr('Invitation link','Link di invito',lang)}/><button class="secondary" onclick={copy}>{copied?tr('Copied!','Copiato!',lang):tr('Copy invite','Copia invito',lang)}</button><p>{state.length} {tr('flags','bandiere',lang)} · {state.format==='text'?tr('Typed answers','Risposte scritte',lang):tr('Multiple choice','Scelta multipla',lang)}</p><button class="primary" disabled={!connected} onclick={()=>send({type:'ready',ready:!state?.players[state.you].ready})}>{state.players[state.you].ready?tr('Not ready','Non pronto',lang):tr('I’m ready!','Sono pronto!',lang)}</button>{#if state.you===0}<button class="primary" disabled={!connected||(state.players.length<2||state.players.length>4)||!state.players.every(p=>p.ready&&p.online)} onclick={()=>send({type:'start'})}>{tr('Start duel','Inizia duello',lang)}</button>{:else}<p>{tr('Waiting for the host to start.','In attesa che l’host inizi.',lang)}</p>{/if}</div>
 {:else if (state.phase==='round'||state.phase==='reveal')&&state.question&&current}
 <div class="timer"><span style:width={Math.min(100,left/(state.phase==='round'?15000:3500)*100)+'%'}></span></div><div class="timer-label"><span>{tr('FLAG','BANDIERA',lang)} {state.index+1}/{state.length}</span><b>{Math.ceil(left/1000)}s</b></div>
 {#if state.tvMode}
 <div class="card tv-controller-status" class:controller-locked={state.phase==='round'&&(sent||!!state.yourPick)} class:controller-correct={state.phase==='reveal'&&tvAnswerCorrect} class:controller-wrong={state.phase==='reveal'&&!tvAnswerCorrect} role="status">
  {#if state.phase==='reveal'}<span class="controller-icon" aria-hidden="true">{tvAnswerCorrect?'✓':'×'}</span><div><h2>{tvAnswerCorrect?tr('Correct!','Esatto!',lang):tr('Not quite!','Non proprio!',lang)}</h2><p>{tr('Correct answer:','Risposta corretta:',lang)} <b>{label(state.round?.correct,lang)}</b></p></div>
  {:else if sent||state.yourPick}<span class="controller-icon" aria-hidden="true">✓</span><div><h2>{tr('Answer locked in!','Risposta confermata!',lang)}</h2><p>{tr('Watch the TV for the result.','Guarda la TV per il risultato.',lang)}</p></div>
  {:else}<span class="controller-icon" aria-hidden="true">📺</span><div><h2>{tr('Look at the TV!','Guarda la TV!',lang)}</h2><p>{state.format==='text'?tr('Type the country below.','Scrivi il paese qui sotto.',lang):tr('Choose your answer below.','Scegli la tua risposta qui sotto.',lang)}</p></div>{/if}
 </div>
 {:else}<div class="flag-stage card"><p class="eyebrow">{tr('SAME FLAG. SAME CLOCK.','STESSA BANDIERA. STESSO TEMPO.',lang)}</p><span class={'flag fi fi-'+current.code.toLowerCase()} role="img" aria-label={tr('Mystery flag','Bandiera misteriosa',lang)}></span><div class="feedback" aria-live="polite">{state.phase==='reveal'?label(state.round?.correct,lang):sent||state.yourPick?tr('Locked in. Let them sweat.','Risposta bloccata. Falli sudare.',lang):tr('Trust your inner atlas.','Fidati del tuo atlante interiore.',lang)}</div></div>{/if}
 {#if state.phase==='reveal'}<div class="online-rivals">{#each state.players as p,i}<div class="card"><b>{p.name}</b><strong class:good={state.round?.picks[i]?.code===state.round?.correct} class:bad={state.round?.picks[i]?.code!==state.round?.correct}>{state.round?.picks[i]?.code===state.round?.correct?'✓':'×'}</strong><small>{label(state.round?.picks[i]?.code,lang)}</small></div>{/each}</div>
 {:else if state.format==='text'}<form class="typing" onsubmit={submit}><input aria-label={tr('Country name','Nome del paese',lang)} bind:value={typed} disabled={sent||!!state.yourPick||!connected||left<=0} autocomplete="off" autocorrect="off" spellcheck={false} maxlength="100" enterkeyhint="done" placeholder={tr('Type a country…','Scrivi un paese…',lang)}/><button class="primary" disabled={!typed.trim()||sent||!!state.yourPick||!connected||left<=0}>{tr('Lock in','Conferma',lang)}</button></form>
 {:else}<div class="options" class:tv-controller-options={state.tvMode}>{#each state.question.options as code,i}<button class="option" class:controller-picked={state.tvMode&&lockedChoice===code&&(sent||!!state.yourPick)} aria-pressed={state.tvMode?lockedChoice===code:undefined} disabled={sent||!!state.yourPick||!connected||(!!state.tvMode&&left<=0)} onclick={()=>answer(code)}><span class="key">{state.tvMode&&lockedChoice===code&&(sent||state.yourPick)?'✓':i+1}</span><span>{label(code,lang)}</span></button>{/each}</div>{/if}
 {:else if state.phase==='finished'}<div class="center result-hero"><div class="trophy">🏆</div><h1>{resultTitle(state,lang)}</h1><p>{tr('Certified geography menace.','Minaccia geografica certificata.',lang)}</p></div><Podium {lang} length={state.length} entries={onlineEntries(state)}/>{#if state.you===0}<button class="primary start" disabled={!connected} onclick={()=>{selected=-1;send({type:'rematch'})}}>{tr('Demand revenge','Esigi la rivincita',lang)} ↻</button>{:else}<p>{tr('Waiting for the host to choose a rematch.','In attesa della rivincita.',lang)}</p>{/if}<div class="review card" class:tv-controller-review={state.tvMode}>{#if !state.tvMode}<WorldMap country={correct} compare={wrong?.code!==correct?.code?wrong:null} {lang}/>{/if}<div class="review-list">{#each state.history as h,i}<button class:selected={selected===i} onclick={()=>selected=i}>{#if !state.tvMode}<span class={'fi fi-'+h.code.toLowerCase()}></span>{/if}<span>{label(h.code,lang)}</span><b>{h.picks[state.you]?.code===h.code?'✓':'×'}</b></button>{/each}</div></div>{/if}
 {/if}
 {#if error}<p class="bad" role="alert">{error}</p>{/if}
</section>

{/if}
