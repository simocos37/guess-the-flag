<script lang="ts">
 import { onDestroy } from 'svelte';
 export let lang:'en'|'it'='en';
 let audio:HTMLAudioElement, url='', filename='', playing=false, volume=.3, error='';
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
 async function choose(e:Event){const input=e.currentTarget as HTMLInputElement;const file=input.files?.[0];if(!file)return;error='';if(file.size>20*1024*1024){error=tr('Choose an audio file under 20 MB.','Scegli un file audio sotto i 20 MB.',lang);return}audio.pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);filename=file.name;audio.src=url;audio.volume=volume;audio.loop=true;await toggle();input.value=''}
 async function toggle(){if(!url)return;if(!audio.paused){audio.pause();return}try{audio.volume=volume;await audio.play();error=''}catch{error=tr('Could not play this format. Try MP3.','Formato non riproducibile. Prova MP3.',lang)}}
 function remove(){audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url='';filename='';error=''}
 onDestroy(()=>{audio?.pause();if(url)URL.revokeObjectURL(url)});
</script>
<audio bind:this={audio} onplay={()=>playing=true} onpause={()=>playing=false} onended={()=>playing=false} loop preload="none"></audio>
<details class="music-control"><summary aria-label={tr('Background music','Musica di sottofondo',lang)}>{playing?'🎵':'♫'}</summary>
 <div class="music-menu card"><b>🎧 {tr('Your soundtrack','La tua colonna sonora',lang)}</b><p>{tr('Choose an audio file on this device. Nothing is uploaded.','Scegli un audio su questo dispositivo. Nessun caricamento.',lang)}</p><label for="music-file">{tr('Choose audio','Scegli audio',lang)}</label><input id="music-file" type="file" accept="audio/*,.ogg,.mp3,.wav,.m4a" onchange={choose}/>
 {#if url}<small>{filename}</small><div class="music-actions"><button class="secondary" onclick={toggle}>{playing?tr('Pause','Pausa',lang):tr('Play loop','Riproduci loop',lang)}</button><button class="text-button" onclick={remove}>{tr('Remove','Rimuovi',lang)}</button></div><label for="music-volume">{tr('Music volume','Volume musica',lang)}</label><input id="music-volume" type="range" min="0" max="1" step=".05" bind:value={volume} oninput={()=>audio.volume=volume}/>{/if}{#if error}<p role="alert" class="bad">{error}</p>{/if}</div>
</details>