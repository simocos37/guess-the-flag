import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMatch, quotas, score, winner, rememberRecent, remaining, ROUND_MS, generateSolo, normalizeName, streak } from '../src/game.ts';
import type { Country, Level, Length } from '../src/game.ts';
const pool:Country[]=Array.from({length:160},(_,i)=>({code:String(i),name:'Country '+i,level:Math.floor(i/40) as Level,region:String(i%5),lat:0,lon:0}));
for(const length of [5,10,20] as Length[])test('balanced unique '+length,()=>{
 for(let trial=0;trial<100;trial++){
 const m=generateMatch(pool,length);
 assert.equal(new Set(m.flat().map(q=>q.country.code)).size,length*2);
 assert.deepEqual(m[0].map(q=>q.country.level),m[1].map(q=>q.country.level));
 for(const set of m){assert.equal(set.length,length);assert.deepEqual(quotas[length].map((_,i)=>set.filter(q=>q.country.level===i).length),quotas[length]);for(const q of set){assert.equal(new Set(q.options.map(c=>c.code)).size,4);assert.ok(q.options.some(c=>c.code===q.country.code));}}
 }
});
test('rotation and score',()=>{const m=generateMatch(pool,10); const recent=rememberRecent([],m);const n=generateMatch(pool,10,recent);assert.ok(n.flat().every(q=>!recent.includes(q.country.code)));
const a=m[0].map(question=>({question,selected:question.country.code,elapsed:1000}));const b=m[1].map(question=>({question,selected:null,elapsed:15000}));assert.deepEqual(score(a),{points:10,accuracy:100,average:1});assert.equal(winner([a,b]),0);assert.equal(winner([b,b]),null);assert.equal(remaining(100,101),0);assert.equal(remaining(20000,0),ROUND_MS);});

test('solo quotas and rotation',()=>{for(const length of [5,10,20] as Length[]){const m=generateSolo(pool,length);assert.equal(m[0].length,length);assert.equal(m[1].length,0);assert.deepEqual(quotas[length].map((_,i)=>m[0].filter(q=>q.country.level===i).length),quotas[length]);assert.equal(new Set(m[0].map(q=>q.country.code)).size,length);const recent=rememberRecent([],m);assert.ok(generateSolo(pool,length,recent)[0].every(q=>!recent.includes(q.country.code)));}});
test('name normalization and streak',()=>{assert.equal(normalizeName('  Côte d’Ivoire! '),'cote d ivoire');const q=generateSolo(pool,5)[0][0];const good={question:q,selected:q.country.code,elapsed:1000};const bad={...good,selected:null};assert.deepEqual(streak([good,good,bad,good]),{current:1,best:2});});
