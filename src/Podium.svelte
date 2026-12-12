<script lang="ts">
 export let lang:'en'|'it'='en';
 export let entries:{name:string;avatar:string;score:number;bestStreak:number;fastest:number|null;timeouts:number;expert:number}[]=[];
 export let length:number=10;
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
 $: ranked=[...entries].sort((a,b)=>b.score-a.score);
 $: best=ranked[0]?.score??0;
 $: fastest=entries.reduce<number|null>((m,e)=>e.fastest===null?m:m===null?e.fastest:Math.min(m,e.fastest),null);
 $: streak=Math.max(0,...entries.map(e=>e.bestStreak));
 function awards(e:typeof entries[number],l:'en'|'it',fast:number|null,maxStreak:number){
  const out:{icon:string;label:string}[]=[];
  if(e.score===length)out.push({icon:'🌍',label:tr('Human atlas','Atlante umano',l)});
  if(e.fastest!==null&&e.fastest===fast)out.push({icon:'⚡',label:tr('Geography speedrun','Geografia a razzo',l)});
  if(e.bestStreak>=3&&e.bestStreak===maxStreak)out.push({icon:'🔥',label:tr('Swallowed an atlas','Ha ingoiato un atlante',l)});
  if(e.expert>0)out.push({icon:'🕵️',label:tr('Flag detective','Detective delle bandiere',l)});
  if(e.timeouts>=2)out.push({icon:'🐢',label:tr('Taking the scenic route','Giro panoramico',l)});
  if(!out.length)out.push(e.score===0?{icon:'🧭',label:tr('GPS under maintenance','GPS in manutenzione',l)}:{icon:'🛂',label:tr('Passport still valid','Passaporto ancora valido',l)});
  return out;
 }
</script>
<section class="podium-section" aria-label={tr('Final podium and awards','Podio finale e premi',lang)}>
 <h2>{tr('The Hall of Flag Fame','La gloria delle bandiere',lang)}</h2>
 <div class="podium" class:single={ranked.length===1}>
 {#each ranked as e}
 {@const rank=1+ranked.filter(p=>p.score>e.score).length}
 <article class="podium-place" class:champion={e.score===best}>
 <span class="podium-medal" aria-hidden="true">{rank===1?'🥇':rank===2?'🥈':rank===3?'🥉':'🏅'}</span><span class="podium-avatar">{e.avatar}</span><b>{e.name}</b><strong>{e.score}<small>/{length}</small></strong>
 <div class="podium-plinth">{rank}</div>
 </article>
 {/each}
 </div>
 <div class="award-grid">{#each ranked as e}<article class="award-card"><b>{e.avatar} {e.name}</b>{#each awards(e,lang,fastest,streak) as award}<span>{award.icon} {award.label}</span>{/each}</article>{/each}</div>
</section>