import { readFileSync, readdirSync, existsSync, lstatSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, relative } from 'node:path';

const svgFiles=[...readdirSync('assets',{recursive:true}).map(x=>'assets/'+x).filter(x=>x.endsWith('.svg'))];
if(process.argv.includes('--generated'))for(const f of ['dist/github-contribution-grid-snake.svg','dist/github-contribution-grid-snake-dark.svg']){
  if(!existsSync(f))throw Error('Missing generated asset: '+f); svgFiles.push(f);
}
for(const f of svgFiles){
  if(!lstatSync(f).isFile())throw Error('Non-regular asset: '+f);
  const s=readFileSync(f,'utf8');
  if(/<(script|foreignObject|iframe)\b|\son\w+\s*=|<!DOCTYPE|<!ENTITY|(?:href|xlink:href)\s*=\s*["'](?!#)|@import\b|url\(\s*(?!#|["']#)/i.test(s))throw Error('Unsafe SVG: '+f);
}
const parser=spawnSync('python3',['-c',`
import sys,xml.etree.ElementTree as ET
for p in sys.argv[1:]:
  root=ET.parse(p).getroot()
  if root.tag != '{http://www.w3.org/2000/svg}svg': raise ValueError(p)
  bounds=root.get('viewBox','').split()
  if len(bounds)!=4 or float(bounds[2])<=0 or float(bounds[3])<=0: raise ValueError('Invalid viewBox '+p)
  ids=[el.get('id') for el in root.iter() if el.get('id')]
  if len(ids)!=len(set(ids)): raise ValueError('Duplicate identifiers '+p)
`,...svgFiles],{stdio:'inherit'});
if(parser.status!==0)throw Error('SVG XML validation failed');
const md=readFileSync('README.md','utf8');
for(const m of md.matchAll(/\b(?:src|srcset)="(assets\/[^"]+)"/g)){
  const filename=m[1], location=resolve(filename);
  if(relative(resolve('assets'),location).startsWith('..')||!existsSync(location))throw Error('Missing README image: '+filename);
}
if(!md.includes('Musfiqur Rahman'))throw Error('Profile identity missing');
const rawLinks=[...md.matchAll(/https:\/\/raw\.githubusercontent\.com\/([^\s"<>]+)/g)].map(m=>m[1]);
if(rawLinks.some(x=>!x.startsWith('Musfiq53062/Musfiq53062/')))throw Error('Unexpected remote profile asset');
if(/<(?:script|iframe)\b|javascript:/i.test(md))throw Error('Unsupported README content');
console.log('Validated '+svgFiles.length+' SVGs, image paths, public profile identity and README safety.');
