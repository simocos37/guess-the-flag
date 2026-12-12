<script lang="ts">
 import { onMount, onDestroy } from 'svelte';
 export let lang:'en'|'it'='en';
 let audio:HTMLAudioElement, playing=false, volume=.3, enabled=true, error='';
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
 function persist(){try{localStorage.setItem('gtf-music',JSON.stringify({enabled,volume}))}catch{}}
 async function play(){if(!audio||!enabled||playing)return;try{audio.volume=volume;await audio.play();error=''}catch{/* Browsers may require a direct user gesture. */}}
 function gesture(e:Event){if((e.target as Element|null)?.closest?.('.music-control'))return;if(enabled)void play()}
 function toggle(){enabled=!enabled;persist();if(enabled)void play();else audio.pause()}
 function setVolume(){audio.volume=volume;persist()}
 onMount(()=>{try{const saved=JSON.parse(localStorage.getItem('gtf-music')??'null');if(saved){enabled=saved.enabled!==false;volume=typeof saved.volume==='number'&&Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.3}}catch{}audio.volume=volume;window.addEventListener('click',gesture);window.addEventListener('keydown',gesture);});
 onDestroy(()=>{audio?.pause();window.removeEventListener('click',gesture);window.removeEventListener('keydown',gesture)});
</script>
<audio bind:this={audio} src={import.meta.env.BASE_URL+'soundtrack.mp3'} onplay={()=>playing=true} onpause={()=>playing=false} onerror={()=>error=tr('Soundtrack unavailable.','Colonna sonora non disponibile.',lang)} loop preload="none"></audio>
<details class="music-control"><summary aria-label={tr('Background music','Musica di sottofondo',lang)}>{enabled?'🎵':'♫'}</summary>
 <div class="music-menu card"><b>🎧 {tr('Original soundtrack','Colonna sonora originale',lang)}</b><p>{tr('The official Guess the Flag theme. Plays after your first interaction.','Il tema ufficiale di Guess the Flag. Parte alla prima interazione.',lang)}</p>
 <div class="music-actions"><button class="secondary" aria-pressed={enabled} onclick={toggle}>{enabled?tr('Mute music','Disattiva musica',lang):tr('Enable music','Attiva musica',lang)}</button></div><label for="music-volume">{tr('Music volume','Volume musica',lang)}</label><input id="music-volume" type="range" min="0" max="1" step=".05" bind:value={volume} oninput={setVolume}/>{#if error}<p role="alert" class="bad">{error}</p>{/if}</div>
</details>
