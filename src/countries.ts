import world from 'world-countries';
import { normalizeName } from './game.ts';
import type { Country, Level } from './game.ts';
// 195-country pool: 193 UN members + two observer states. Tiers are subjective starter estimates.
const tiers = [
'AR AU AT BE BR CA CN DK EG FI FR DE GR IN ID IE IT JP MX NL NZ NO PK PL PT RU SA ZA ES SE CH TH TR UA GB US KR',
'AL DZ AM AZ BD BY BO BA BG CL CO CR HR CU CY CZ DO EC EE ET GE GH HU IS IQ IR IL JM JO KZ KE KW AE LV LB LT MY MA NP NG KP PE PH RO RS SG SK SI LK TN UY VE VN',
'AF AO BH BJ BT BW BN BF BI KH CM CI TD CG CD DJ SV GQ ER SZ GA GM GT GN GY HT HN KG LA LS LR LY MG MW ML MR MD MN ME MZ MM NA NI NE MK OM PA PY QA RW SN SL SO SD SS SR SY TJ TZ TL TG TT TM UG UZ YE ZM ZW PS',
'AD AG BS BB BZ CV CF KM DM FJ GD GW KI LI LU MV MT MH MU FM MC NR PW PG KN LC VC WS SM ST SC SB TO TV VU VA'
];
const rows=world as unknown as {cca2:string; region:string;latlng:number[];ccn3:string;capital:string[];area:number;landlocked:boolean;altSpellings:string[];translations?:{ita?:{common:string;official:string}};name:{common:string;official:string}}[];
const byCode=new Map(rows.map(c=>[c.cca2,c]));
export const countries:Country[]=tiers.flatMap((list,level)=>list.split(' ').map(code=>{
 const c=byCode.get(code); if(!c)throw new Error('Missing country '+code);
 return {code,name:c.name.common,level:level as Level,region:c.region,lat:c.latlng[0],lon:c.latlng[1]};
}));
export function countryName(country:Country,lang:'en'|'it'){
 const overrides:Record<string,[string,string]>={CG:['Republic of the Congo','Repubblica del Congo'],CD:['DR Congo','RD del Congo'],PS:['Palestine','Palestina'],VA:['Vatican City','Città del Vaticano'],KR:['South Korea','Corea del Sud'],KP:['North Korea','Corea del Nord']};
 if(overrides[country.code])return overrides[country.code][lang==='en'?0:1];
 return new Intl.DisplayNames([lang],{type:'region'}).of(country.code)??country.name;
}

export function countryDetails(code:string){return byCode.get(code)}
const aliases:Record<string,string[]>={US:['USA','United States of America','Stati Uniti d America'],GB:['UK','Great Britain','Gran Bretagna','Regno Unito'],CZ:['Czech Republic','Repubblica Ceca'],CI:['Ivory Coast','Costa d Avorio'],CV:['Cape Verde','Capo Verde'],SZ:['Swaziland'],TR:['Turkey','Turchia'],MM:['Burma','Birmania'],CD:['DRC','Congo Kinshasa','Repubblica Democratica del Congo'],CG:['Congo Brazzaville','Repubblica del Congo'],KR:['Republic of Korea','Corea del Sud'],KP:['DPRK','Corea del Nord'],VA:['Vatican','Vaticano','Holy See','Santa Sede'],AE:['UAE','Emirati Arabi Uniti'],TL:['East Timor','Timor Est'],PS:['State of Palestine','Palestina'],MK:['Macedonia','North Macedonia','Macedonia del Nord']};
export function resolveCountry(value:string):Country|null{
 const normalized=normalizeName(value);if(normalized.length<3)return null;
 const matches=countries.filter(c=>{const d=byCode.get(c.code)!;return [countryName(c,'en'),countryName(c,'it'),d.name.common,d.name.official,d.translations?.ita?.common,d.translations?.ita?.official,...(aliases[c.code]??[])].some(n=>n&&normalizeName(n)===normalized)});
 return matches.length===1?matches[0]:null;
}
