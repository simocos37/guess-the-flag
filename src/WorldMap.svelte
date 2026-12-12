<script lang="ts">
 import { geoEqualEarth, geoPath } from 'd3-geo';
 import { feature } from 'topojson-client';
 import type { Topology, GeometryCollection } from 'topojson-specification';
 import atlas from 'world-atlas/countries-110m.json';
 import type { Country } from './game';
 import {countryName} from './countries';
 export let country:Country|null=null;
 export let lang:'en'|'it'='en';
 const topology=atlas as unknown as Topology<{countries:GeometryCollection}>;
 const features=feature(topology,topology.objects.countries);
 const projection=geoEqualEarth().fitExtent([[12,12],[708,354]],{type:'Sphere'});
 const path=geoPath(projection);
 const shapes=features.features.map(f=>path(f)??'');
 $: marker=country?projection([country.lon,country.lat]):null;
</script>
<div class="map"><svg viewBox="0 0 720 366" role="img" aria-label={country?(lang==='it'?'Posizione approssimativa: ':'Approximate location: ')+countryName(country,lang):'World map'}><path class="sphere" d={path({type:'Sphere'})??''}/>{#each shapes as d}<path class="land" {d}/>{/each}{#if marker}<circle class="marker-halo" cx={marker[0]} cy={marker[1]} r="13"/><circle class="marker" cx={marker[0]} cy={marker[1]} r="5"/>{/if}</svg>{#if country}<div class="map-label"><span class={'fi fi-'+country.code.toLowerCase()}></span><strong>{countryName(country,lang)}</strong><small>{country.region}</small></div>{/if}</div>