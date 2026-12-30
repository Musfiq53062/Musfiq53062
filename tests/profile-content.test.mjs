import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {skillRows} from '../.github/scripts/skill-icons.mjs';
const profile=readFileSync('README.md','utf8');
test('skill rows use the current local icons and load once per category',()=>{
 for(const [file,svg] of skillRows()){
  assert.equal(profile.split(`src="${file}"`).length-1,1,file);
  assert.equal(readFileSync(file,'utf8'),svg,'Rebuild with node .github/scripts/skill-icons.mjs');
 }
 assert.ok(!profile.includes('src="assets/icons/'));
});
test('public profile uses confirmed recognition count, current email and dataset before conference papers',()=>{
 assert.match(profile,/Five-time Dean's List/);
 assert.match(profile,/mailto:rahmanmdmusfiqur3@gmail\.com/);
 assert.match(profile,/1 published dataset\*\* · \*\*3 conference papers accepted and presented/);
 assert.ok(profile.indexOf('### Published dataset')<profile.indexOf('### Conference papers'));
 assert.match(profile,/10\.17632\/yp5y4thtfm\.1/);
});
test('approved public engineering showcase links to the actual project deployments',()=>{
 for(const project of ['Car-Rental-management','3D-Nature-Scene','OpenGL-Rasterization-Lab']){
  assert.ok(profile.includes('https://musfiq53062.github.io/'+project+'/'));
 }
 assert.ok(profile.includes('https://github.com/Musfiq53062/Data-Structures-and-Algorithms-Cpp'));
});

test('profile navigation points to real Markdown sections and labels the live portfolio',()=>{
 const headings=profile.split('\n').filter(line=>/^#{1,6} /.test(line)).map(line=>line.replace(/^#{1,6} /,'').toLowerCase().replace(/[()&/]/g,'').replace(/ /g,'-'));
 for(const m of profile.matchAll(/\]\(#([a-z0-9-]+)\)/g))assert.ok(headings.includes(m[1]),'Missing profile section: '+m[1]);
 assert.ok(profile.split('## About me')[0].includes('](#featured-aiml-projects)'),'Missing featured AI/ML link');
 assert.match(profile,/Visit my live portfolio/);
 assert.match(profile,/configured for six-hour scheduled runs/);
 assert.match(profile,/last successful refresh/);
 assert.match(profile,/C\+\+17 · Java/);
});

test('featured research links directly to the notebook and both sets of recorded results',()=>{
 const section=profile.split('## Featured AI/ML projects')[1].split('## Research')[0];
 for(const path of [
  'Load-Shedding-Severity-Classification/blob/main/notebooks/load_shedding_severity.ipynb',
  'Load-Shedding-Severity-Classification/blob/main/results/model_comparison.csv',
  'Pawsight/blob/main/results/few_shot_results.csv'
 ])assert.ok(section.includes('](https://github.com/Musfiq53062/'+path+')'),path);
});

test('public README contains crawlable name and university identity rather than relying on SVG text',()=>{
 const section=profile.split('## About me')[1].split('## Featured AI/ML projects')[0];
 assert.match(section,/Md\. Musfiqur Rahman/);
 assert.match(section,/American International University–Bangladesh \(AIUB\), Dhaka, Bangladesh/);
 assert.match(profile,/\[CV\]\(https:\/\/musfiq53062\.github\.io\/Portfolio\/documents\/Md-Musfiqur-Rahman-CV\.pdf\)/);
});
