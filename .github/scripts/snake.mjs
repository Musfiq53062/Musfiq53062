import { OWNER, guard, writeSvg, isMain } from './common.mjs';
import { collect, metrics, level } from './telemetry.mjs';
import { mkdirSync } from 'node:fs';

// A deterministic snake glides through the ACTUAL public contribution grid.
// Positive cells fade after being visited. No artificial activity is introduced.
const palettes={
  light:{bg:'#ffffff',stroke:'#d0d7de',label:'#354052',cells:['#ebedf0','#9be9a8','#40c463','#30a14e','#216e39'],snake:'#6f42c1'},
  dark:{bg:'#0d1117',stroke:'#30363d',label:'#c9d1d9',cells:['#161b22','#0e4429','#006d32','#26a641','#39d353'],snake:'#a78bfa'}
};
export function snake(days,theme){
  if(!days.length || !palettes[theme])throw Error('Invalid snake input');
  const p=palettes[theme],m=metrics(days),W=880,H=182,duration=24;
  const point=d=>[44+d.col*15,46+d.row*15];
  // Consecutive adjacent rows within alternating columns; bridge the two partial
  // weeks (no cells are fabricated). Close the path below the contribution grid.
  const sorted=[...days].sort((a,b)=>a.col-b.col || (a.col%2?b.row-a.row:a.row-b.row));
  const points=sorted.map(point);
  const route=[...points,[points.at(-1)[0],166],[points[0][0],166],points[0]];
  const dist=[0];for(let i=1;i<route.length;i++)dist.push(dist.at(-1)+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
  const total=dist.at(-1),index=new Map(sorted.map((d,i)=>[d.date,i]));
  const path=route.map((pt,i)=>(i?'L':'M')+pt.join(' ')).join(' ');
  const cells=days.map(d=>{
    const [x,y]=point(d),color=p.cells[level(d.n,m.peak)];
    return `<rect x="${x-5.5}" y="${y-5.5}" width="11" height="11" rx="2" fill="${p.cells[0]}"/><rect class="activity" x="${x-5.5}" y="${y-5.5}" width="11" height="11" rx="2" fill="${color}"><title>${d.date}: ${d.n}</title></rect>`;
  }).join('');
  // Start one loop in the past so the whole tail is present on frame one.
  // Delay each smaller segment by the time it takes to travel seven pixels.
  const lag=7*duration/total;
  const snakeParts=Array.from({length:9},(_,i)=>{
    const begin=(-duration+i*lag).toFixed(4);
    return `<circle r="${Math.max(2.5,5.4-i*.31).toFixed(2)}" fill="${p.snake}" opacity="${(1-i*.055).toFixed(2)}"><animateMotion path="${path}" dur="${duration}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
  }).reverse().join('');
  const overlay=days.filter(d=>d.n>0).map(d=>{
    const [x,y]=point(d),t=Math.max(.00001,Math.min(.99999,dist[index.get(d.date)]/total)).toFixed(5);
    return `<rect class="consumed" x="${x-5.5}" y="${y-5.5}" width="11" height="11" rx="2" fill="${p.cells[0]}" opacity="0"><animate attributeName="opacity" calcMode="discrete" values="0;1;0" keyTimes="0;${t};1" dur="${duration}s" repeatCount="indefinite"/></rect>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">Contribution snake</title><desc id="desc">Animated snake traverses ${OWNER}'s actual GitHub contribution calendar from ${days[0].date} to ${days.at(-1).date}: ${m.total} contributions. The contribution data is unchanged by animation.</desc><style>@media(prefers-reduced-motion:reduce){.motion,.consumed{display:none}}</style><rect width="${W}" height="${H}" rx="12" fill="${p.bg}"/><rect x="1" y="1" width="${W-2}" height="${H-2}" rx="12" stroke="${p.stroke}" fill="none"/><text x="34" y="25" fill="${p.label}" font-family="Segoe UI,system-ui,sans-serif" font-size="14">Contribution snake · public calendar · ${days[0].date} → ${days.at(-1).date}</text>${cells}${overlay}<g class="motion">${snakeParts}</g></svg>\n`;
}
if(isMain(import.meta.url)){
  const {days}=await collect(guard());
  mkdirSync('dist',{recursive:true});
  for(const theme of ['light','dark'])writeSvg('dist/github-contribution-grid-snake'+(theme==='dark'?'-dark':'')+'.svg',snake(days,theme));
  console.log('Generated both snake themes from the live calendar.');
}
