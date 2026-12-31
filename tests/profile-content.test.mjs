import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {skillRows} from '../.github/scripts/skill-icons.mjs';
const profile=readFileSync('README.md','utf8');

test('single integrated neural hero and skill rows render current local icons once',()=>{
 assert.equal(profile.split('src="assets/hero.svg"').length-1,1);
 assert.doesNotMatch(profile,/src="assets\/(intro|badges)\.svg"/);
 const hero=readFileSync('assets/hero.svg','utf8');
 assert.match(hero,/Md. Musfiqur/);
 assert.match(hero,/Rahman/);
 assert.match(hero,/OPEN TO INTERNSHIPS/);
 assert.match(hero,/prefers-reduced-motion/);
 for(const [file,svg] of skillRows()){
  assert.equal(profile.split('src="'+file+'"').length-1,1,file);
  assert.equal(readFileSync(file,'utf8'),svg,'Rebuild with node .github/scripts/skill-icons.mjs');
 }
 assert.ok(!profile.includes('src="assets/icons/'));
 for(const title of ['<strong>Languages</strong>','<strong>AI / ML and data</strong>','<strong>Web, backend and databases</strong>','<strong>Engineering and deployment</strong>'])assert.ok(profile.includes(title));
});

test('public profile excludes detailed publications and academic credential details',()=>{
 assert.match(profile,/mailto:rahmanmdmusfiqur3@gmail\.com/);
 assert.doesNotMatch(profile,/CGPA|Dean.s List|assets\/certificates|SSC Certificate|HSC Certificate|Academic Transcript/);
 const badge=readFileSync('assets/badges.svg','utf8');
 assert.doesNotMatch(badge,/CGPA|3\.93/);
 assert.match(badge,/AI\/ML · Research/);
});

test('featured AI/ML and nine selected software projects have real repository and evidence links',()=>{
 const ml=profile.split('<summary><strong>Featured AI/ML projects</strong></summary>')[1].split('</details>')[0];
 for(const path of ['Load-Shedding-Severity-Classification/blob/main/notebooks/load_shedding_severity.ipynb','Load-Shedding-Severity-Classification/blob/main/results/model_comparison.csv','Pawsight/blob/main/results/few_shot_results.csv','Pawsight#limitations'])assert.ok(ml.includes('https://github.com/Musfiq53062/'+path),path);
 assert.match(ml,/no clinical validation/i);
 const work=profile.split('<summary><strong>Selected software projects</strong></summary>')[1].split('</details>')[0];
 for(const project of ['LifeOs','CMS','Car-Rental-management','Pharmacy_Management_System_CSharp','Data-Structures-and-Algorithms-Cpp','3D-Nature-Scene','OpenGL-Rasterization-Lab','dotnet_lab'])assert.ok(work.includes('https://github.com/Musfiq53062/'+project+')'),project);
 assert.ok(work.includes('https://github.com/BorobhaiRion/Webtech-Group-4'));
 for(const project of ['Car-Rental-management','3D-Nature-Scene','OpenGL-Rasterization-Lab'])assert.ok(work.includes('https://musfiq53062.github.io/'+project+'/'));
 assert.equal((work.match(/^- \*\*\[/gm)||[]).length,9);
 assert.ok(!profile.includes('## Selected work'));
});

test('research and publications section is absent while ongoing research is independent',()=>{
 assert.doesNotMatch(profile,/^## Research & publications$/mi);
 assert.doesNotMatch(profile,/^### Conference papers|Paper ID (5090|1610|2253)|10\.17632\/yp5y4thtfm\.1/m);
 assert.match(profile,/<details>\n<summary><strong>Ongoing Research<\/strong><\/summary>/);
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
 assert.match(profile,/\*\*Md\. Musfiqur Rahman\*\*/);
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

test('six approved feature cards link to their correct repository or live demonstration',()=>{
 const cards={
 regional:'https://github.com/Musfiq53062/Load-Shedding-Severity-Classification',
 pawsight:'https://github.com/Musfiq53062/Pawsight',
 lifeos:'https://lifeos-musfiq53062.vercel.app/',
 cms:'https://cms-musfiq53062.vercel.app/',
 'car-rental':'https://musfiq53062.github.io/Car-Rental-management/',
 pharmacy:'https://github.com/Musfiq53062/Pharmacy_Management_System_CSharp'
 };
 for(const [name,url] of Object.entries(cards)){
  const asset='assets/projects/'+name+'.svg';
  assert.equal(profile.split('src="'+asset+'"').length-1,1);
  assert.ok(profile.includes('<a href="'+url+'"><img src="'+asset+'" width="49%" alt="'));
  const svg=readFileSync(asset,'utf8');
  assert.match(svg,/<title id="title">/);
  assert.match(svg,/<desc id="desc">/);
 }
 assert.match(readFileSync('assets/projects/regional.svg','utf8'),/92\.2%/);
 assert.match(readFileSync('assets/projects/pawsight.svg','utf8'),/91\.69%/);
 assert.match(readFileSync('assets/projects/pawsight.svg','utf8'),/not clinically validated/);
 assert.ok(profile.indexOf('## 01 · Featured Work')<profile.indexOf('## 02 · Technical Stack'));
 assert.ok(profile.indexOf('## 02 · Technical Stack')<profile.indexOf('## 03 · GitHub Activity'));
});
