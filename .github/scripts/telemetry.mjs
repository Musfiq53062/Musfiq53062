import { OWNER, guard, request, integer, writeSvg, isMain, bgDefs, panel } from './common.mjs';

export const DAY=86400000;
export function parseDate(s){
  if(typeof s!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw Error('Invalid calendar date');
  const n=Date.parse(s+'T00:00:00Z');
  if(!Number.isFinite(n) || new Date(n).toISOString().slice(0,10)!==s)throw Error('Invalid calendar date');
  return n;
}
export const isoDate=n=>new Date(n).toISOString().slice(0,10);
export function period(now=new Date()){
  const end=now.toISOString().slice(0,10),start=isoDate(parseDate(end)-364*DAY);
  return {start,end,from:start+'T00:00:00Z',to:now.toISOString()};
}
export function normalize(cal,start,end){
  const first=parseDate(start),last=parseDate(end);
  if(last<first || last-first>364*DAY || !cal || !Array.isArray(cal.weeks))throw Error('Invalid calendar range');
  const observed=new Map();
  for(const week of cal.weeks){
    if(!Array.isArray(week.contributionDays))throw Error('Invalid contribution week');
    for(const d of week.contributionDays){
      const t=parseDate(d.date),n=integer(d.contributionCount);
      if(t<first || t>last)continue;
      if(observed.has(t))throw Error('Duplicate calendar day');
      observed.set(t,n);
    }
  }
  const days=[];
  for(let t=first;t<=last;t+=DAY){
    if(!observed.has(t))throw Error('Missing calendar day');
    const d=new Date(t), col=Math.floor((t-first+new Date(first).getUTCDay()*DAY)/(7*DAY));
    days.push({date:isoDate(t),n:observed.get(t),row:d.getUTCDay(),col});
  }
  const total=integer(days.reduce((a,d)=>a+d.n,0));
  if(total!==integer(cal.totalContributions))throw Error('Calendar totals disagree');
  return days;
}
export function metrics(days){
  let longest=0,run=0;
  for(const d of days){
    run=d.n>0?run+1:0;
    longest=Math.max(longest,run);
  }
  let current=0;
  // Do not break an active streak while the most recent UTC day is incomplete.
  for(let i=days.length-1;i>=0;i--){
    if(days[i].n>0)current++;
    else if(i!==days.length-1)break;
  }
  return {total:days.reduce((a,d)=>a+d.n,0),current,longest,peak:Math.max(0,...days.map(d=>d.n))};
}
export const level=(n,max)=>n===0?0:max<=1?4:Math.min(4,1+Math.floor(Math.log(n)/Math.log(max)*3.999));
const ramp=['#141c27','#0d3f43','#126a63','#1aa08a','#5eead4'];
export function publicProfileCounts(u,verifiedRepos){
  const fields={repos:verifiedRepos,followers:u.followers?.totalCount,following:u.following?.totalCount};
  return Object.fromEntries(Object.entries(fields).filter(([,v])=>Number.isSafeInteger(v)&&v>=0));
}
// Read repository count from the anonymous public profile, not the authenticated
// repository connection (which can include inaccessible/private repositories).
export function parsePublicRepoCount(html){
  const counts=[];
  for(const m of html.matchAll(/<a\b[^>]*href="\/Musfiq53062\?tab=repositories"[^>]*>([\s\S]*?)<\/a>/g)){
    const count=m[1].match(/<span\b[^>]*class="Counter"[^>]*>\s*([0-9,]+)\s*<\/span>/);
    if(count)counts.push(integer(Number(count[1].replaceAll(',',''))));
  }
  if(!counts.length||counts.some(n=>n!==counts[0]))throw Error('Unverified public repository count');
  return counts[0];
}
async function collectPublicRepoCount(){
  try{
    const r=await fetch('https://github.com/'+OWNER,{credentials:'omit',redirect:'error',headers:{Accept:'text/html','Accept-Language':'en-US','User-Agent':'public-profile-calendar'},signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('Unavailable public profile');
    const html=await r.text();if(html.length>1000000)throw Error('Unexpected profile response');
    return parsePublicRepoCount(html);
  }catch{console.log('Anonymous public repository count unavailable; omitting it.');return undefined;}
}
export function telemetryTiles(days,extras={}){
  const m=metrics(days),counts=extras.counts||{},types=extras.types;
  const verifiedTypes=extras.source==='api'&&types&&['commits','prs','issues'].every(k=>Number.isSafeInteger(types[k])&&types[k]>=0);
  return [
    [m.total,'contributions','#5eead4'],[m.current,'day streak','#38bdf8'],[m.longest,'best streak','#a78bfa'],
    ...(verifiedTypes?[[types.commits,'commits','#a5b4fc'],[types.prs,'pull requests','#fdba74'],[types.issues,'issues','#f9a8d4']]:
      [[days.filter(d=>d.n>0).length,'active days','#a5b4fc'],[m.peak,'peak day','#fdba74'],[counts.following,'following','#f9a8d4']]),
    [counts.repos,'public repos','#cbd5e1'],[counts.followers,'followers','#cbd5e1']
  ];
}
export function render(days, extras={}){
  if(!days.length)throw Error('Calendar empty');
  const m=metrics(days),W=1100,H=400,x0=40,step=19;
  const tiles=telemetryTiles(days,extras);
  const cards=tiles.map(([v,k,c],i)=>{
    const value=Number.isSafeInteger(v)&&v>=0?String(v):'—';const x=x0+i*128;
    return `<g class="tile"><rect x="${x}" y="103" width="118" height="78" rx="12" fill="#111827" stroke="#28364a"/><text x="${x+59}" y="135" text-anchor="middle" font-size="27" font-weight="650" fill="${c}">${value}</text><text x="${x+59}" y="161" text-anchor="middle" font-size="12" fill="#b0bed1">${k}</text></g>`;
  }).join('');
  // A partial first month may share a column with the next one. Give
  // the label to the month that starts there, keeping both sets of cells.
  const starts=days.filter((d,i)=>i===0 || d.date.endsWith('-01'));
  const labels=starts.map((d,i)=>{
    if(starts[i+1] && starts[i+1].col-d.col<2)return '';
    const text=new Date(d.date+'T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'});
    return `<text x="${x0+d.col*step}" y="207" font-size="11" fill="#9baac0">${text}</text>`;
  }).join('');
  const cells=days.map((d)=>{
    const x=x0+d.col*step,y=217+d.row*step;
    return `<rect x="${x}" y="${y}" width="15" height="15" rx="3" fill="${ramp[level(d.n,m.peak)]}" class="cell"><title>${d.date}: ${d.n}</title></rect>`;
  }).join('');
  const source=extras.source==='public-profile'?'Public GitHub profile':'GitHub API';
  const detailed=tiles[3][1]==='commits';
  const note=detailed?'Contribution counts by type.':'Daily totals from the public calendar.';
  const desc=tiles.map(([v,k])=>`${Number.isSafeInteger(v)&&v>=0?v:'Unavailable'} ${k}`).join(', ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">Contribution telemetry</title><desc id="desc">${m.total} contributions, ${m.current} day current streak, ${m.longest} day best streak. ${days[0].date} to ${days.at(-1).date}. ${desc}.</desc>${bgDefs}<style>.tile{animation:rise .7s ease-out both}.cell{animation:fade .9s ease-out both}@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}@keyframes fade{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){.tile,.cell{animation:none}}</style>${panel(W,H)}<g font-family="Segoe UI, system-ui,sans-serif"><text x="40" y="40" font-size="22" font-weight="650" fill="#e2e8f0">Contribution telemetry</text><text x="40" y="67" font-size="14" fill="#b0bed1">${days[0].date} → ${days.at(-1).date} · ${source} · ${days.length} days · UTC</text><circle cx="972" cy="34" r="4" fill="#5eead4"/><text x="1060" y="39" text-anchor="end" font-size="12" fill="#5eead4">PUBLIC</text><rect x="40" y="85" width="1020" height="1" fill="url(#rule)"/>${cards}${labels}${cells}<g font-family="Consolas, monospace" font-size="12" fill="#9baac0"><text x="40" y="366">Less</text>${ramp.map((c,i)=>`<rect x="${83+i*19}" y="355" width="15" height="15" rx="3" fill="${c}"/>`).join('')}<text x="183" y="366">More</text><text x="1060" y="366" text-anchor="end">Peak day · ${m.peak}</text></g><text x="40" y="389" font-size="11.5" fill="#b0bed1">${note} A day without activity breaks the streak only after midnight UTC.</text></g></svg>\n`;
}
// The unauthenticated public calendar is an independent source of visitor-visible
// aggregate daily counts. No credential, private repository identity, or API-only
// restricted total is used in this fallback. Fail closed on incomplete markup.
export function parsePublicYear(html,year){
  const rows=[],seen=new Set();
  const pattern=/<td\b([^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*)>\s*<\/td>\s*<tool-tip\b([^>]*)>([^<]+)<\/tool-tip>/g;
  for(const [,attrs,date,tooltip,label] of html.matchAll(pattern)){
    if(!date.startsWith(year+'-'))continue;
    const id=attrs.match(/\bid="([^"]+)"/)?.[1];
    if(!id || tooltip.match(/\bfor="([^"]+)"/)?.[1]!==id)throw Error('Unpaired public calendar day');
    const t=parseDate(date);
    if(seen.has(t))throw Error('Duplicate public calendar day');
    seen.add(t);
    const m=label.trim().match(/^(No|[0-9][0-9,]*) contributions? on [A-Za-z]+ [0-9]{1,2}(?:st|nd|rd|th)\.$/);
    if(!m)throw Error('Unrecognized public calendar label');
    rows.push({date,contributionCount:integer(m[1]==='No'?0:Number(m[1].replaceAll(',','')))});
  }
  const start=year+'-01-01',end=year+'-12-31',expected=(parseDate(end)-parseDate(start))/DAY+1;
  const h=html.match(/<h2\b[^>]*id="js-contribution-activity-description"[^>]*>\s*([0-9][0-9,]*)\s+contributions?\s+in\s+(\d{4})\s*<\/h2>/);
  if(!h || h[2]!==String(year) || rows.length!==expected)throw Error('Incomplete public calendar year');
  const total=integer(Number(h[1].replaceAll(',','')));
  if(rows.reduce((a,r)=>a+r.contributionCount,0)!==total)throw Error('Public calendar totals disagree');
  return rows;
}
export async function collectPublicProfile(p){
  const years=[...new Set([p.start.slice(0,4),p.end.slice(0,4)])];
  const flattened=[];
  for(const year of years){
    const url=new URL('https://github.com/users/'+OWNER+'/contributions');
    url.searchParams.set('from',year+'-01-01');url.searchParams.set('to',year+'-12-31');
    const res=await fetch(url,{credentials:'omit',redirect:'error',headers:{Accept:'text/html','Accept-Language':'en-US','User-Agent':'public-profile-calendar'},signal:AbortSignal.timeout(15000)});
    if(!res.ok)throw Error('Public profile calendar not available: HTTP '+res.status);
    const html=await res.text();
    if(html.length>800000)throw Error('Unexpected public calendar response size');
    flattened.push(...parsePublicYear(html,year));
  }
  const selected=flattened.filter(r=>r.date>=p.start&&r.date<=p.end);
  const days=normalize({totalContributions:selected.reduce((n,r)=>n+r.contributionCount,0),weeks:[{contributionDays:selected}]},p.start,p.end);
  return {days,extras:{source:'public-profile'}};
}
const QUERY=`query($login:String!, $from:DateTime!, $to:DateTime!) { user(login:$login){login followers{totalCount} following{totalCount} contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}restrictedContributionsCount totalCommitContributions totalPullRequestContributions totalIssueContributions}}}`;
export async function collect(token,now=new Date()){
  const p=period(now);
  const res=await request('/graphql',token,{query:QUERY,variables:{login:OWNER,from:p.from,to:p.to}});
  const u=res.data?.user;
  if(u?.login!==OWNER)throw Error('Wrong calendar owner');
  const c=u.contributionsCollection;
  const counts=publicProfileCounts(u,await collectPublicRepoCount());
  // The built-in token is scoped to this public profile repository, not private projects.
  // A restricted contribution total can indicate anonymized private counts in the visible calendar.
  // We cannot safely identify those calendar days; leave the previous public-only output intact.
  if(integer(c.restrictedContributionsCount, 'restricted contributions') !== 0) {
    console.log('API calendar contains restricted counts; using only the unauthenticated public profile calendar.');
    const publicResult=await collectPublicProfile(p);
    publicResult.extras.counts=counts;
    return publicResult;
  }
  const days=normalize(c.contributionCalendar,p.start,p.end);
  return {days,extras:{source:'api',counts,types:{commits:c.totalCommitContributions,prs:c.totalPullRequestContributions,issues:c.totalIssueContributions}}};
}
if(isMain(import.meta.url)){
  const {days,extras}=await collect(guard());
  writeSvg('assets/telemetry.svg',render(days,extras));
  console.log('Generated contribution telemetry from a verified public calendar.');
}
