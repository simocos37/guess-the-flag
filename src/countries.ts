import world from 'world-countries';
import type { Country, Level } from './game.ts';
// 195-country pool: 193 UN members + two observer states. Tiers are subjective starter estimates.
const tiers = [
'AR AU AT BE BR CA CN DK EG FI FR DE GR IN ID IE IT JP MX NL NZ NO PK PL PT RU SA ZA ES SE CH TH TR UA GB US KR',
'AL DZ AM AZ BD BY BO BA BG CL CO CR HR CU CY CZ DO EC EE ET GE GH HU IS IQ IR IL JM JO KZ KE LV LB LT MY MA NP NG KP PE PH RO RS SG SK SI LK TW TN UY VE VN',
'AF AO BH BJ BT BW BN BF BI KH CM TD CG CD DJ SV GQ ER SZ GA GM GT GN GY HT HN KG LA LS LR LY MG MW ML MR MD MN ME MZ MM NA NI NE MK OM PA PY QA RW SN SL SO SD SS SR SY TJ TZ TL TG TT TM UG UZ YE ZM ZW PS',
'AD AG BS BB BZ CV CF KM DM FJ GD GW KI LI LU MV MT MH MU FM MC NR PW PG KN LC VC WS SM ST SC SB TO TV VU VA'
];
const rows=world as unknown as {cca2:string; name:{common:string};region:string;latlng:number[]}[];
const byCode=new Map(rows.map(c=>[c.cca2,c]));
export const countries:Country[]=tiers.flatMap((list,level)=>list.split(' ').filter(code=>code!=='TW').map(code=>{
 const c=byCode.get(code); if(!c)throw new Error('Missing country '+code);
 return {code,name:c.name.common,level:level as Level,region:c.region,lat:c.latlng[0],lon:c.latlng[1]};
}));
export function countryName(country:Country,lang:'en'|'it'){
 const overrides:Record<string,[string,string]>={CG:['Republic of the Congo','Repubblica del Congo'],CD:['DR Congo','RD del Congo'],PS:['Palestine','Palestina'],VA:['Vatican City','Città del Vaticano'],KR:['South Korea','Corea del Sud'],KP:['North Korea','Corea del Nord']};
 if(overrides[country.code])return overrides[country.code][lang==='en'?0:1];
 return new Intl.DisplayNames([lang],{type:'region'}).of(country.code)??country.name;
}
