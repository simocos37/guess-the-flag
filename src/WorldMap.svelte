<script lang="ts">
 import { geoEqualEarth, geoPath } from 'd3-geo';
 import { feature } from 'topojson-client';
 import type { Topology, GeometryCollection } from 'topojson-specification';
 import atlas from 'world-atlas/countries-50m.json';
 import type { Country } from './game';
 import {countryName,countryDetails} from './countries';
 export let country:Country|null=null;
 export let compare:Country|null=null;
 export let lang:'en'|'it'='en';
 const topology=atlas as unknown as Topology<{countries:GeometryCollection}>;
 const features=feature(topology,topology.objects.countries);
 const projection=geoEqualEarth().fitExtent([[12,12],[708,354]],{type:'Sphere'});
 const path=geoPath(projection);
 const shapes=features.features.map(f=>({id:Number(f.id),d:path(f)??'',bounds:path.bounds(f)}));
 const W=720,H=366;
 let svg:SVGSVGElement;
 let zoom=1,cx=W/2,cy=H/2,drag:{x:number;y:number;cx:number;cy:number}|null=null;
 $: marker=country?projection([country.lon,country.lat]):null;
 $: other=compare?projection([compare.lon,compare.lat]):null;
 $: details=country?countryDetails(country.code):undefined;
 $: target=details?Number(details.ccn3):0;
 $: rival=compare?Number(countryDetails(compare.code)?.ccn3):0;
 $: focus(country,compare);
 $: viewBox=[cx-W/zoom/2,cy-H/zoom/2,W/zoom,H/zoom].join(' ');
 function clamp(){cx=Math.max(W/zoom/2,Math.min(W-W/zoom/2,cx));cy=Math.max(H/zoom/2,Math.min(H-H/zoom/2,cy))}
 function focus(c:Country|null,otherCountry:Country|null){
  if(!c){reset();return}
  const a=projection([c.lon,c.lat]);if(!a){reset();return}
  const b=otherCountry?projection([otherCountry.lon,otherCountry.lat]):null;
  const shape=shapes.find(s=>s.id===Number(countryDetails(c.code)?.ccn3));
  if(b){cx=(a[0]+b[0])/2;cy=(a[1]+b[1])/2;zoom=Math.max(1,Math.min(7,W/(Math.abs(a[0]-b[0])+100),H/(Math.abs(a[1]-b[1])+80)))}
  else {cx=a[0];cy=a[1];const bounds=shape?.bounds;zoom=bounds?Math.max(1,Math.min(12,W/(bounds[1][0]-bounds[0][0]+65),H/(bounds[1][1]-bounds[0][1]+50))):10}
  clamp();
 }
 function reset(){zoom=1;cx=W/2;cy=H/2}
 function magnify(factor:number){zoom=Math.max(1,Math.min(16,zoom*factor));clamp()}
 function down(e:PointerEvent){if(zoom<=1)return;drag={x:e.clientX,y:e.clientY,cx,cy};svg.setPointerCapture(e.pointerId)}
 function move(e:PointerEvent){if(!drag)return;const rect=svg.getBoundingClientRect();cx=drag.cx-(e.clientX-drag.x)*W/zoom/rect.width;cy=drag.cy-(e.clientY-drag.y)*H/zoom/rect.height;clamp()}
 function end(){drag=null}
 function keyboard(e:KeyboardEvent){const delta=40/zoom;if(e.key==='ArrowLeft')cx-=delta;else if(e.key==='ArrowRight')cx+=delta;else if(e.key==='ArrowUp')cy-=delta;else if(e.key==='ArrowDown')cy+=delta;else return;e.preventDefault();clamp()}
 const tr=(en:string,it:string,l:'en'|'it')=>l==='it'?it:en;
</script>
<div class="map"><div class="map-toolbar"><span>🧭 {tr('ATLAS MODE','MODALITÀ ATLANTE',lang)}</span><div><button onclick={()=>magnify(1/1.5)} aria-label={tr('Zoom out','Riduci zoom',lang)}>−</button><button onclick={()=>magnify(1.5)} aria-label={tr('Zoom in','Ingrandisci',lang)}>+</button><button onclick={reset}>{tr('World','Mondo',lang)}</button><button onclick={()=>focus(country,compare)}>{tr('Locate','Localizza',lang)}</button></div></div>
<svg bind:this={svg} {viewBox} role="img" aria-label={country?(lang==='it'?'Posizione approssimativa: ':'Approximate location: ')+countryName(country,lang):'World map'} tabindex="0" onpointerdown={down} onpointermove={move} onpointerup={end} onpointercancel={end} onkeydown={keyboard}><path class="sphere" d={path({type:'Sphere'})??''}/>{#each shapes as shape}<path class="land" class:target={!!target&&shape.id===target} class:rival={!!rival&&shape.id===rival} d={shape.d}/>{/each}{#if other}<circle class="marker-halo wrong-marker" cx={other[0]} cy={other[1]} r={10/zoom}/><circle class="wrong-marker marker" cx={other[0]} cy={other[1]} r={4/zoom}/>{/if}{#if marker}<circle class="marker-halo" cx={marker[0]} cy={marker[1]} r={13/zoom}/><circle class="marker" cx={marker[0]} cy={marker[1]} r={5/zoom}/>{/if}</svg>
{#if country}<div class="map-label"><span class={'fi fi-'+country.code.toLowerCase()}></span><strong>{countryName(country,lang)}</strong>{#if compare}<span class="bad">✕ {countryName(compare,lang)}</span>{/if}</div><div class="geo-facts"><span><small>{tr('Capital','Capitale',lang)}</small><b>{details?.capital?.join(', ')||'—'}</b></span><span><small>{tr('Region','Regione',lang)}</small><b>{lang==='it'?(({Africa:'Africa',Americas:'Americhe',Asia:'Asia',Europe:'Europa',Oceania:'Oceania'} as Record<string,string>)[country.region]??country.region):country.region}</b></span><span><small>{tr('Area','Superficie',lang)}</small><b>{details?.area?.toLocaleString(lang)} km²</b></span></div><p class="map-fact">{details?.landlocked?tr('Fun fact: this country has no coastline!','Curiosità: questo paese non ha sbocchi sul mare!',lang):tr('This country has access to the sea.','Questo paese ha accesso al mare.',lang)} {tr('Borders and markers are approximate.','Confini e indicatori approssimativi.',lang)}</p>{/if}</div>