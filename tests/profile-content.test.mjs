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

test('featured AI/ML and nine selected software projects have real repository and evidence links',()=>{
 const ml=profile.split('## Featured AI/ML projects')[1].split('## Research')[0];
 for(const path of ['Load-Shedding-Severity-Classification/blob/main/notebooks/load_shedding_severity.ipynb','Load-Shedding-Severity-Classification/blob/main/results/model_comparison.csv','Pawsight/blob/main/results/few_shot_results.csv','Pawsight#limitations'])assert.ok(ml.includes('https://github.com/Musfiq53062/'+path),path);
 assert.match(ml,/no clinical validation/i);
 const work=profile.split('## Selected software projects')[1].split('## Technical stack')[0];
 for(const project of ['LifeOs','CMS','Car-Rental-management','Pharmacy_Management_System_CSharp','Data-Structures-and-Algorithms-Cpp','3D-Nature-Scene','OpenGL-Rasterization-Lab','dotnet_lab'])assert.ok(work.includes('https://github.com/Musfiq53062/'+project+')'),project);
 assert.ok(work.includes('https://github.com/BorobhaiRion/Webtech-Group-4'));
 for(const project of ['Car-Rental-management','3D-Nature-Scene','OpenGL-Rasterization-Lab'])assert.ok(work.includes('https://musfiq53062.github.io/'+project+'/'));
 assert.equal((work.match(/^- \*\*\[/gm)||[]).length,9);
 assert.ok(!profile.includes('## Selected work'));
});

test('individual confirmed conference papers retain verified titles, roles and no credential links',()=>{
 const papers=profile.split('### Conference papers (accepted and presented)')[1].split('<details>')[0];
 assert.equal((papers.match(/^\d+\. \*\*/gm)||[]).length,3);
 for(const title of [
  'Explainable Machine Learning for Regional Load-Shedding Severity Classification Using Supply-Side Constraints in Bangladesh',
  'Compact and Explainable Multi-Class Cyber-Attack Detection: A Comparative Evaluation of Ensemble and Deep Learning Models',
  'Binary Detection of National Load-Shedding Events in Bangladesh Using Subnational Electricity Demand-Supply Indicators'
 ]) assert.ok(papers.includes(title),title);
 for(const role of ['First author and presenter','Second author','Third author'])assert.ok(papers.includes(role));
 for(const id of ['5090','1610','2253'])assert.ok(papers.includes('Paper ID '+id));
 assert.ok(papers.includes('https://vpc.aiub.edu/Files/student-research/'));
 assert.ok(papers.includes('https://iccit.org.bd/2026/about-iccit/'));
 assert.doesNotMatch(papers,/assets\/certificates|doi\.org\//);
});

test('profile navigation points to real sections and the public portfolio',()=>{
 const headings=profile.split('\n').filter(line=>/^#{1,6} /.test(line)).map(line=>line.replace(/^#{1,6} /,'').toLowerCase().replace(/[()&/]/g,'').replace(/ /g,'-'));
 for(const m of profile.matchAll(/\]\(#([a-z0-9-]+)\)/g))assert.ok(headings.includes(m[1]),'Missing profile section: '+m[1]);
 assert.match(profile,/\[Portfolio\]\(https:\/\/musfiq53062\.github\.io\/Portfolio\/\)/);
 assert.match(profile,/C\+\+17 · Java/);
 assert.match(profile,/\[CV\]\(https:\/\/musfiq53062\.github\.io\/Portfolio\/documents\/Md-Musfiqur-Rahman-CV\.pdf\)/);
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
