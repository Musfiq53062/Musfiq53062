import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const profile=readFileSync('README.md','utf8');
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
 assert.match(profile,/Visit my live portfolio/);
 assert.match(profile,/configured for six-hour scheduled runs/);
 assert.match(profile,/last successful refresh/);
 assert.match(profile,/C\+\+17 · Java/);
});
