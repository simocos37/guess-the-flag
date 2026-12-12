<script lang="ts">
 import { onMount, onDestroy } from 'svelte';
 export let lang:'en'|'it'='en';
 export let enabled=true;
 let audio:HTMLAudioElement, playing=false;
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
 async function play(){if(!audio||!enabled||playing)return;try{await audio.play();if(!enabled)audio.pause()}catch{/* Browsers may require a direct user gesture. */}}
 function gesture(e:Event){if((e.target as Element|null)?.closest?.('.music-control'))return;if(enabled)void play()}
 function toggle(){enabled=!enabled;if(enabled)void play();else audio?.pause()}
 onMount(()=>{window.addEventListener('click',gesture);window.addEventListener('keydown',gesture)});
 onDestroy(()=>{audio?.pause();window.removeEventListener('click',gesture);window.removeEventListener('keydown',gesture)});
</script>
<audio bind:this={audio} src={import.meta.env.BASE_URL+'soundtrack-f073edaa.mp3'} onplay={()=>playing=true} onpause={()=>playing=false} loop preload="none"></audio>
<button class="icon-button music-control" aria-label={enabled?tr('Mute audio','Disattiva audio',lang):tr('Enable audio','Attiva audio',lang)} aria-pressed={enabled} onclick={toggle}>{enabled?'🔊':'🔇'}</button>
