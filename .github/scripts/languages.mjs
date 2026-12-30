import { OWNER, guard, request, integer, esc, writeSvg, isMain, bgDefs, panel } from './common.mjs';

// The denominator is GitHub Linguist bytes from non-fork, non-archived,
// non-empty public repos owned by this account, excluding the profile repo.
export function eligible(r) {
  return r?.owner?.login === OWNER && r.private === false && r.visibility === 'public' &&
    r.fork===false && r.archived===false && Number.isSafeInteger(r.size) && r.size>0 &&
    typeof r.name==='string' && /^[A-Za-z0-9._-]+$/.test(r.name) && r.name.toLowerCase()!==OWNER.toLowerCase();
}
export function aggregate(records) {
  const counts = new Map();
  for (const record of records) {
    if (!record || Array.isArray(record) || typeof record!=='object') throw Error('Invalid language result');
    for (const [name, n] of Object.entries(record)) {
      if (!name || name.length>100) throw Error('Invalid language name');
      integer(n,'language bytes');
      counts.set(name,integer((counts.get(name)||0)+n,'language bytes'));
    }
  }
  const sorted=[...counts].filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1] || (a[0]<b[0]?-1:1));
  const total=integer(sorted.reduce((sum,[,n])=>sum+n,0),'total bytes');
  if (!total) return {total,rows:[]};
  let rows = sorted.slice(0,9);
  if (sorted.length>9) rows.push(['Other languages',sorted.slice(9).reduce((s,[,n])=>s+n,0)]);
  // Largest remainder allocation, percentages always sum to exactly 100.0%.
  const scaled=rows.map(([name,bytes])=>({name,bytes,tenths:Math.floor(bytes/total*1000),remainder:bytes/total*1000%1}));
  let rest=1000-scaled.reduce((n,r)=>n+r.tenths,0);
  for (const r of [...scaled].sort((a,b)=>b.remainder-a.remainder || (a.name<b.name?-1:1))) if(rest>0){r.tenths++;rest--;}
  return {total,rows:scaled};
}
export function render(stats, repoCount) {
  const {rows,total}=stats, W=880, H=Math.max(190,156+rows.length*30);
  const colors=['#f0a35e','#5eead4','#8b5cf6','#38bdf8','#a5b4fc','#e07b9b','#94a3b8','#f7df1e','#5bcb95','#64748b'];
  let x=34;
  const bar=rows.map((r,i)=>{const w=812*r.bytes/total, old=x; x+=w; return `<rect x="${old.toFixed(4)}" y="92" width="${w.toFixed(4)}" height="16" fill="${colors[i]}"><title>${esc(r.name)} — ${(r.tenths/10).toFixed(1)}%</title></rect>`}).join('');
  const labels=rows.map((r,i)=>{
    const y=138+i*30, w=480*r.bytes/total;
    return `<g><circle cx="40" cy="${y-4}" r="5" fill="${colors[i]}"/><text x="53" y="${y}" font-size="16" fill="#e2e8f0">${esc(r.name)}</text><rect x="292" y="${y-12}" width="480" height="8" rx="4" fill="#182437"/><rect x="292" y="${y-12}" width="${w.toFixed(3)}" height="8" rx="4" fill="${colors[i]}"/><text x="846" y="${y}" text-anchor="end" font-size="16" font-weight="600" fill="${colors[i]}">${(r.tenths/10).toFixed(1)}%</text></g>`
  }).join('');
  const summary=rows.length ? rows.map(r=>esc(r.name)+' '+(r.tenths/10).toFixed(1)+'%').join(', ') : 'No eligible language bytes';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">Repository language usage</title><desc id="desc">${summary}. Not a proficiency measure.</desc>${bgDefs}${panel(W,H)}<g font-family="Segoe UI, system-ui,sans-serif"><text x="34" y="42" font-size="20" font-weight="600" fill="#e2e8f0">Language distribution</text><text x="34" y="66" font-size="14" fill="#94a3b8">Public original active repositories · by Linguist bytes · notebooks included</text><rect x="34" y="76" width="812" height="1" fill="url(#rule)"/>${rows.length?bar+labels:'<text x="34" y="132" fill="#94a3b8">No eligible language data.</text>'}<text x="34" y="${H-17}" font-size="12" fill="#94a3b8">${repoCount} eligible public repositories · language usage, not skill proficiency</text></g></svg>\n`;
}
export async function collect(token) {
  const repos = new Map();
  let ended=false;
  for(let page=1;page<=100;page++){
    const result=await request('/users/'+OWNER+'/repos?type=owner&per_page=100&page='+page,token);
    if(!Array.isArray(result))throw Error('Invalid repository list');
    for(const r of result) if(eligible(r)) repos.set(r.name,r);
    if(result.length<100){ended=true;break;}
  }
  if(!ended)throw Error('Repository pagination cap reached');
  const names=[...repos.keys()].sort();
  const records=[];
  for(let i=0;i<names.length;i+=4){
    records.push(...await Promise.all(names.slice(i,i+4).map(n=>request('/repos/'+OWNER+'/'+encodeURIComponent(n)+'/languages',token))));
  }
  return {stats:aggregate(records), repoCount:names.length};
}
if(isMain(import.meta.url)){
  const {stats,repoCount}=await collect(guard());
  writeSvg('assets/langs.svg', render(stats,repoCount));
  console.log('Generated language distribution from '+repoCount+' public repositories.');
}
