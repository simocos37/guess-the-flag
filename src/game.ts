export type Level = 0 | 1 | 2 | 3;
export type Length = 5 | 10 | 20;
export type Country = { code: string; name: string; level: Level; region: string; lat: number; lon: number };
export type Question = { country: Country; options: Country[] };
export type Answer = { question: Question; selected: string | null; elapsed: number; typed?: string };
export const ROUND_MS = 15_000;
export const quotas: Record<Length, number[]> = {5:[1,2,1,1],10:[3,3,3,1],20:[6,6,6,2]};
export function shuffle<T>(items: readonly T[], rng = Math.random): T[] {
  const out = [...items];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1)); [out[i],out[j]]=[out[j],out[i]];}
  return out;
}
export function generateMatch(countries: Country[], length: Length, recent: string[] = [], rng = Math.random): [Question[], Question[]] {
  const sets: [Country[],Country[]] = [[],[]];
  const recentSet=new Set(recent);
  quotas[length].forEach((n,level)=>{
    const pool=countries.filter(c=>c.level===level);
    const fresh=shuffle(pool.filter(c=>!recentSet.has(c.code)),rng);
    const old=shuffle(pool.filter(c=>recentSet.has(c.code)),rng);
    const picks=[...fresh,...old].slice(0,n*2);
    if(picks.length!==n*2) throw new Error('Not enough flags for a fair match');
    sets[0].push(...picks.slice(0,n)); sets[1].push(...picks.slice(n));
  });
  const targets=new Set(sets.flat().map(c=>c.code));
  const order=shuffle(quotas[length].flatMap((n,i)=>Array<Level>(n).fill(i as Level)),rng);
  return sets.map(set=>{
    const pools=([0,1,2,3] as Level[]).map(l=>shuffle(set.filter(c=>c.level===l),rng));
    return order.map(level=>{
      const country=pools[level].pop()!;
      // Prefer distractors from the same region and tier; exclude all match targets.
      const others=countries.filter(c=>!targets.has(c.code));
      const similar=shuffle(others.filter(c=>c.region===country.region && c.level===country.level),rng);
      const nearby=shuffle(others.filter(c=>c.region===country.region && c.level!==country.level),rng);
      const distant=shuffle(others.filter(c=>c.region!==country.region),rng);
      const options=shuffle([country,...[...similar,...nearby,...distant].slice(0,3)],rng);
      if(options.length!==4) throw new Error('Insufficient answer options');
      return {country,options};
    });
  }) as [Question[],Question[]];
}
export const isCorrect=(a:Answer)=>a.selected===a.question.country.code;
export function score(answers: Answer[]) {
  const correct=answers.filter(isCorrect);
  return { points:correct.length, accuracy:answers.length?Math.round(correct.length/answers.length*100):0, average:answers.length?answers.reduce((sum,a)=>sum+a.elapsed,0)/answers.length/1000:0 };
}
export function winner(answers:[Answer[],Answer[]]): 0|1|null {
  const a=score(answers[0]).points,b=score(answers[1]).points;
  return a===b?null:a>b?0:1;
}
export function rememberRecent(old:string[], match:Question[][]) {
  const current=match.flat().map(q=>q.country.code);
  return [...current,...old.filter(code=>!current.includes(code))].slice(0,100);
}
export function remaining(deadline:number, now:number){return Math.max(0,Math.min(ROUND_MS,deadline-now));}

export function streak(answers:Answer[]) {let current=0,best=0;for(const a of answers){current=isCorrect(a)?current+1:0;best=Math.max(best,current)}return {current,best}}
export function normalizeName(value:string){return value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
export function generateSolo(countries:Country[], length:Length, recent:string[]=[]):[Question[],Question[]] {
 const seen=new Set(recent);
 const picks=quotas[length].flatMap((n,level)=>{const pool=countries.filter(c=>c.level===level);return [...shuffle(pool.filter(c=>!seen.has(c.code))),...shuffle(pool.filter(c=>seen.has(c.code)))].slice(0,n)});
 const targets=new Set(picks.map(c=>c.code));
 return [shuffle(picks).map(country=>({country,options:shuffle([country,...shuffle(countries.filter(c=>!targets.has(c.code)&&c.region===country.region)).concat(shuffle(countries.filter(c=>!targets.has(c.code)&&c.region!==country.region))).slice(0,3)])})),[]];
}
