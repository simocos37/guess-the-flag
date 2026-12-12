<script lang="ts">
 import { onMount } from 'svelte';
 export let lang:'en'|'it'='en';
 type InstallPrompt=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
 let offer:InstallPrompt|null=null, installed=false, help=false;
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
 onMount(()=>{
  const media=window.matchMedia('(display-mode: standalone)');
  const check=()=>{installed=media.matches||(navigator as Navigator & {standalone?:boolean}).standalone===true};
  function prompt(e:Event){e.preventDefault();offer=e as InstallPrompt}
  function done(){installed=true;offer=null;help=false}
  check();media.addEventListener('change',check);
  window.addEventListener('beforeinstallprompt',prompt);
  window.addEventListener('appinstalled',done);
  return()=>{media.removeEventListener('change',check);window.removeEventListener('beforeinstallprompt',prompt);window.removeEventListener('appinstalled',done)};
 });
 async function install(){
  if(!offer){help=!help;return}
  const current=offer;offer=null;
  try{await current.prompt();const choice=await current.userChoice;if(choice.outcome==='accepted'){help=false;installed=true}else help=false}catch{help=true}
 }
</script>
{#if !installed}
 <div class="install-app">
  <button class="secondary" onclick={install}>📲 {tr('Install app','Installa app',lang)}</button>
  {#if help}<div class="install-help" role="status">{tr('Android or desktop: open your browser menu and choose Install app or Add to Home screen. iPhone/iPad: open in Safari, tap Share, then Add to Home Screen. Online play requires internet.','Android o computer: apri il menu del browser e scegli Installa app o Aggiungi alla schermata Home. iPhone/iPad: apri in Safari, tocca Condividi, poi Aggiungi alla schermata Home. Per giocare online serve internet.',lang)}</div>{/if}
 </div>
{/if}
<style>
 .install-app{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 16px}
 .install-app button{font-size:13px;padding:8px 13px}
 .install-help{font-size:13px;color:var(--muted);max-width:620px;line-height:1.55}
</style>
