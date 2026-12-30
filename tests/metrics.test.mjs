import test from 'node:test';
import assert from 'node:assert/strict';
import { eligible, aggregate, render as languages } from '../.github/scripts/languages.mjs';
import { metrics, normalize, parseDate, period, level, render as telemetry } from '../.github/scripts/telemetry.mjs';
import { snake } from '../.github/scripts/snake.mjs';

const repo={name:'project',owner:{login:'Musfiq53062'},private:false,visibility:'public',fork:false,archived:false,size:1};
test('only eligible public original active owner repositories',()=>{
  assert(eligible(repo));
  for(const patch of [{name:'Musfiq53062'},{private:true},{visibility:'private'},{fork:true},{archived:true},{size:0},{owner:{login:'someone'}}])assert(!eligible({...repo,...patch}));
});
test('language aggregation combines byte counts with deterministic exact rounding',()=>{
  const x=aggregate([{Java:10,Python:10},{Java:0,JavaScript:10}]);
  assert.equal(x.total,30);
  assert.equal(x.rows.reduce((a,r)=>a+r.tenths,0),1000);
  assert.deepEqual(x.rows.map(r=>r.name),['Java','JavaScript','Python']);
});
test('invalid language payloads fail closed and no fake empty-data percentage',()=>{
  for(const bad of [null,[],{Python:-1},{Python:'5'},{Python:1.3}])assert.throws(()=>aggregate([bad]));
  assert.deepEqual(aggregate([{}]),{total:0,rows:[]});
  assert.match(languages(aggregate([]),0),/No eligible language data/);
});
test('language row cap aggregates remaining real bytes as Other',()=>{
  const rows=Object.fromEntries(Array.from({length:15},(_,i)=>['L'+i,i+1]));
  const x=aggregate([rows]);assert.equal(x.rows.length,10);
  assert.equal(x.rows.reduce((a,r)=>a+r.bytes,0),x.total);
  assert.equal(x.rows.at(-1).name,'Other languages');
});
const raw=[{date:'2024-02-28',contributionCount:2},{date:'2024-02-29',contributionCount:1},{date:'2024-03-01',contributionCount:0}];
const cal={totalContributions:3,weeks:[{contributionDays:raw}]};
test('UTC date parsing and leap-day calendar continuity',()=>{
  assert.equal(parseDate('2024-03-01')-parseDate('2024-02-29'),86400000);
  assert.throws(()=>parseDate('2023-02-29'));
  const {start,end}=period(new Date('2024-03-01T10:00:00Z'));
  assert.equal(parseDate(end)-parseDate(start),364*86400000);
  const days=normalize(cal,'2024-02-28','2024-03-01');
  assert.deepEqual(days.map(d=>d.row),[3,4,5]);
  assert.deepEqual(metrics(days),{total:3,current:2,longest:2,peak:2});
});
test('calendar totals, missing days and duplicate dates are validated',()=>{
  assert.throws(()=>normalize({...cal,totalContributions:4},'2024-02-28','2024-03-01'));
  assert.throws(()=>normalize({totalContributions:3,weeks:[{contributionDays:raw.filter((_,i)=>i!==2)}]},'2024-02-28','2024-03-01'));
  assert.throws(()=>normalize({totalContributions:3,weeks:[{contributionDays:[...raw,raw[0]]}]},'2024-02-28','2024-03-01'));
});
test('streak break and zero/max-one gradient levels',()=>{
  assert.deepEqual(metrics([{n:1},{n:0},{n:0}]),{total:1,current:0,longest:1,peak:1});
  assert.equal(level(0,0),0);assert.equal(level(1,1),4);assert.equal(level(4,4),4);
});
test('rendered calendar and snakes are data-derived, theme aware and reduced-motion friendly',()=>{
  const days=normalize(cal,'2024-02-28','2024-03-01');
  const t=telemetry(days,{commits:2,prs:0,issues:1});
  const light=snake(days,'light'),dark=snake(days,'dark');
  assert.match(t,/3 contributions, 2 day current streak/);
  for(const s of [light,dark]){assert.match(s,/2024-02-29: 1/);assert.match(s,/animateMotion/);assert.match(s,/prefers-reduced-motion/);assert.match(s,/3 contributions/);}
  assert.notEqual(light,dark);
});

test('REST pagination traverses pages, deduplicates, and queries only eligible public repos', async()=>{
  const { collect }=await import('../.github/scripts/languages.mjs');
  const original=globalThis.fetch,calls=[];
  globalThis.fetch=async(url,opts)=>{
    calls.push([String(url),opts.redirect]);
    const u=new URL(url),page=u.searchParams.get('page');
    let data;
    if(u.pathname.endsWith('/repos')&&page==='1')data=[repo,...Array.from({length:99},(_,i)=>({...repo,name:'ignored-'+i,private:true,visibility:'private'}))];
    else if(u.pathname.endsWith('/repos')&&page==='2')data=[repo,{...repo,name:'second'}];
    else if(u.pathname.endsWith('/project/languages'))data={Python:50};
    else if(u.pathname.endsWith('/second/languages'))data={Java:25,Python:25};
    else throw Error('Unexpected API call');
    return new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
  };
  try{
    const result=await collect('unit-test-token');
    assert.equal(result.repoCount,2); assert.equal(result.stats.total,100);assert.equal(calls.length,4);
    assert(calls.every(([url,redirect])=>url.startsWith('https://api.github.com/')&&redirect==='error'));
    assert(!calls.some(([url])=>url.includes('ignored-')));
  } finally { globalThis.fetch=original; }
});
test('calendar collector fails closed on restricted counts and wrong user', async()=>{
  const {collect}=await import('../.github/scripts/telemetry.mjs');
  const original=globalThis.fetch;
  try{
    for(const u of [{login:'Musfiq53062',contributionsCollection:{restrictedContributionsCount:1}},{login:'someone'}]){
      globalThis.fetch=async()=>new Response(JSON.stringify({data:{user:u}}),{status:200});
      await assert.rejects(collect('unit-test-token'),/restricted counts|Wrong calendar owner/);
    }
  }finally{globalThis.fetch=original;}
});
test('API client refuses a different origin before attempting any fetch', async()=>{
  const {request}=await import('../.github/scripts/common.mjs');
  await assert.rejects(request('https://example.invalid/path','unit-test-token'),/Invalid API endpoint/);
});
