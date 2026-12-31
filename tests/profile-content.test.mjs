import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {skillRows} from '../.github/scripts/skill-icons.mjs';
const profile=readFileSync('README.md','utf8');

test('restored banners and skill rows use current local icons once',()=>{
 for(const file of ['assets/hero.svg','assets/intro.svg','assets/badges.svg']){
  assert.equal(profile.split('src="'+file+'"').length-1,1,file);
 }
 for(const [file,svg] of skillRows()){
  assert.equal(profile.split('src="'+file+'"').length-1,1,file);
  assert.equal(readFileSync(file,'utf8'),svg,'Rebuild with node .github/scripts/skill-icons.mjs');
 }
 assert.ok(!profile.includes('src="assets/icons/'));
 for(const title of ['### Languages','### AI / ML and data','### Web, backend and databases','### Engineering and deployment'])assert.ok(profile.includes(title));
});

test('public profile keeps verified research accomplishments and excludes academic credential details',()=>{
 assert.match(profile,/mailto:rahmanmdmusfiqur3@gmail\.com/);
 assert.match(profile,/Three conference papers accepted and presented \(IEEE i-COSTE and ICCIT 2026\) and one published dataset/);
 assert.match(profile,/10\.17632\/yp5y4thtfm\.1/);
 assert.doesNotMatch(profile,/CGPA|Dean.s List|assets\/certificates|SSC Certificate|HSC Certificate|Academic Transcript/);
 const badge=readFileSync('assets/badges.svg','utf8');
 assert.doesNotMatch(badge,/CGPA|3\.93/);
 assert.match(badge,/AI\/ML · Research/);
});

test('selected work links to the six implemented flagship repositories',()=>{
 const work=profile.split('## Selected work')[1].split('## Research')[0];
 for(const project of ['Load-Shedding-Severity-Classification','Pawsight','CMS','LifeOs','Pharmacy_Management_System_CSharp','Car-Rental-management']){
  assert.ok(work.includes('https://github.com/Musfiq53062/'+project+')'),project);
 }
 assert.equal((work.match(/^\| \[/gm)||[]).length,6);
});

test('profile navigation points to real sections and the public portfolio',()=>{
 const headings=profile.split('\n').filter(line=>/^#{1,6} /.test(line)).map(line=>line.replace(/^#{1,6} /,'').toLowerCase().replace(/[()&/]/g,'').replace(/ /g,'-'));
 for(const m of profile.matchAll(/\]\(#([a-z0-9-]+)\)/g))assert.ok(headings.includes(m[1]),'Missing profile section: '+m[1]);
 assert.match(profile,/\[Portfolio\]\(https:\/\/musfiq53062\.github\.io\/Portfolio\/\)/);
 assert.match(profile,/C\+\+17 · Java/);
});

test('restored authentic contribution and language visualizations are included once',()=>{
 for(const f of ['assets/telemetry.svg','assets/langs.svg'])assert.equal(profile.split('src="'+f+'"').length-1,1,f);
 assert.match(profile,/configured for six-hour scheduled runs/);
 assert.match(profile,/last successful refresh/);
 assert.match(profile,/github-contribution-grid-snake-dark\.svg/);
 assert.match(profile,/github-contribution-grid-snake\.svg/);
 assert.match(profile,/prefers-color-scheme: dark/);
 assert.match(profile,/prefers-color-scheme: light/);
});

test('name and undergraduate identity remain crawlable and ongoing research stays title/status-only',()=>{
 assert.match(profile,/^# Md\. Musfiqur Rahman$/m);
 assert.match(profile,/CSE undergraduate at American International University–Bangladesh/);
 const ongoing=profile.split('<summary><strong>Ongoing Research</strong></summary>')[1].split('</details>')[0];
 const lines=ongoing.split('\n').filter(x=>x.startsWith('- '));
 assert.deepEqual(lines,[
  '- **Reducing Defect Escapes in Multi-View Industrial Inspection Through Visibility Prediction and Selective Processing** — Implementation and experimental validation in progress.',
  '- **Position-Sensitive Evidence Extraction for Long-Context Bangla Question Answering** — Manuscript under revision.',
  '- **Gene Expression Prediction** — Research in progress.'
 ]);
 assert.doesNotMatch(ongoing,/https?:\/\//);
});
