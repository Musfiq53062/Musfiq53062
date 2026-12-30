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

test('a short December at the start of the grid does not hide January',()=>{
  const start='2025-12-31', end='2026-12-30';
  const contributionDays=Array.from({length:365},(_,i)=>({
    date:new Date(parseDate(start)+i*86400000).toISOString().slice(0,10), contributionCount:0
  }));
  const days=normalize({totalContributions:0,weeks:[{contributionDays}]},start,end);
  const chart=telemetry(days);
  const labels=[...chart.matchAll(/>([A-Z][a-z]{2})<\/text>/g)].map(m=>m[1]);
  assert.deepEqual(labels,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '));
  assert.ok(chart.includes(start) && chart.includes(end));
  assert.equal(chart.match(/class="cell"/g).length,365);
});

test('each snake segment trails the head around the loop in both themes',()=>{
  const days=normalize(cal,'2024-02-28','2024-03-01');
  for(const theme of ['light','dark']){
    const svg=snake(days,theme);
    const parts=[...svg.matchAll(/<circle r="([\d.]+)"[^>]*><animateMotion [^>]*dur="([\d.]+)s" begin="(-?[\d.]+)s"/g)]
      .map(([,radius,dur,begin])=>({radius:+radius,dur:+dur,begin:+begin})).sort((a,b)=>b.radius-a.radius);
    assert.ok(parts.length>1);
    const head=parts[0];
    assert.equal(Math.abs(head.begin%head.dur),0);
    for(let i=1;i<parts.length;i++){
      const lag=(parts[i].begin-head.begin+head.dur)%head.dur;
      assert.ok(lag>0 && lag<head.dur/2,'Tail must follow the head');
      assert.ok(parts[i].begin>parts[i-1].begin);
    }
  }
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
function publicYear(year,oneDate){
  const start=Date.parse(year+'-01-01T00:00:00Z'),end=Date.parse(year+'-12-31T00:00:00Z');
  let body='',count=0;
  for(let t=start;t<=end;t+=86400000){
    const date=new Date(t).toISOString().slice(0,10),id='cell-'+date,n=date===oneDate?1:0;
    count+=n;
    body+=`<td data-date="${date}" id="${id}"></td><tool-tip for="${id}">${n?'1 contribution':'No contributions'} on January 1st.</tool-tip>`;
  }
  return `<h2 id="js-contribution-activity-description">${count} contributions in ${year}</h2>${body}`;
}
test('restricted API counts are never rendered; fallback uses only anonymous public day counts',async()=>{
  const {collect}=await import('../.github/scripts/telemetry.mjs');
  const original=globalThis.fetch,calls=[];
  try{
    globalThis.fetch=async(url,options)=>{
      const u=new URL(url);calls.push({url:u.href,options});
      if(u.hostname==='api.github.com')return new Response(JSON.stringify({data:{user:{login:'Musfiq53062',contributionsCollection:{restrictedContributionsCount:999}}}}),{status:200});
      const year=u.searchParams.get('from').slice(0,4);
      return new Response(publicYear(year,'2024-03-01'),{status:200});
    };
    const result=await collect('unit-test-token',new Date('2024-03-01T10:00:00Z'));
    assert.equal(result.extras.source,'public-profile');
    assert.equal(metrics(result.days).total,1);
    assert.equal(result.days.length,365);
    assert(calls.slice(1).every(c=>!c.options.headers.authorization&&!c.options.headers.Authorization&&c.options.credentials==='omit'&&c.options.redirect==='error'));
    assert.match(telemetry(result.days,result.extras),/Public GitHub profile/);
    assert.doesNotMatch(telemetry(result.days,result.extras),/>999</);
  }finally{globalThis.fetch=original;}
});
test('wrong API identity is refused, and a malformed or incomplete anonymous calendar fails closed',async()=>{
  const {collect,parsePublicYear}=await import('../.github/scripts/telemetry.mjs');
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify({data:{user:{login:'someone'}}}),{status:200});
    await assert.rejects(collect('unit-test-token'),/Wrong calendar owner/);
    const html=publicYear('2024','2024-03-01');
    assert.equal(parsePublicYear(html,'2024').length,366);
    assert.throws(()=>parsePublicYear(html.replace('1 contributions in','2 contributions in'),'2024'),/totals disagree/);
    assert.throws(()=>parsePublicYear(html.replace('for="cell-2024-01-01"','for="wrong"'),'2024'),/Unpaired/);
    assert.throws(()=>parsePublicYear(html.slice(0,-100),'2024'),/Incomplete/);
  }finally{globalThis.fetch=original;}
});
test('API client refuses a different origin before attempting any fetch', async()=>{
  const {request}=await import('../.github/scripts/common.mjs');
  await assert.rejects(request('https://example.invalid/path','unit-test-token'),/Invalid API endpoint/);
});

test('dashboard shows eight meaningful metrics and omits unverified type-specific breakdown', async()=>{
  const { telemetryTiles,publicProfileCounts }=await import('../.github/scripts/telemetry.mjs');
  const days=normalize(cal,'2024-02-28','2024-03-01');
  const counts=publicProfileCounts({repositories:{totalCount:22},followers:{totalCount:0},following:{totalCount:3}},16);
  assert.deepEqual(counts,{repos:16,followers:0,following:3});
  const fallback=telemetryTiles(days,{source:'public-profile',counts,types:{commits:999,prs:888,issues:777}});
  assert.equal(fallback.length,8);
  assert.deepEqual(fallback.map(t=>t[1]),['contributions','day streak','best streak','active days','peak day','following','public repos','followers']);
  assert(!fallback.some(t=>[999,888,777].includes(t[0])));
  const full=telemetryTiles(days,{source:'api',counts,types:{commits:2,prs:1,issues:0}});
  assert.deepEqual(full.slice(3,6).map(t=>t.slice(0,2)),[[2,'commits'],[1,'pull requests'],[0,'issues']]);
  assert.match(telemetry(days,{}),/>—<\/text>/);
});


test('public repository count comes only from anonymous profile tab', async()=>{
  const {parsePublicRepoCount,publicProfileCounts}=await import('../.github/scripts/telemetry.mjs');
  const link=n=>`<a data-tab-item="repositories" href="/Musfiq53062?tab=repositories">Repositories <span class="Counter">${n}</span></a>`;
  assert.equal(parsePublicRepoCount(link(16)+link(16)),16);
  assert.throws(()=>parsePublicRepoCount(link(16)+link(22)));
  assert.throws(()=>parsePublicRepoCount('<span class="Counter">22</span>'));
  assert.equal(publicProfileCounts({repositories:{totalCount:22}}).repos,undefined);
});
