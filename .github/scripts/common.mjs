import { writeFileSync, renameSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const OWNER = 'Musfiq53062';
export const REPO = OWNER + '/' + OWNER;
export const API = 'https://api.github.com';
export const isMain = (url) => process.argv[1] && pathToFileURL(process.argv[1]).href === url;
export function guard() {
  if (process.env.GITHUB_REPOSITORY && process.env.GITHUB_REPOSITORY !== REPO) throw Error('Wrong repository');
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw Error('GITHUB_TOKEN required');
  return token;
}
export const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function integer(n, label='count') {
  if (!Number.isSafeInteger(n) || n < 0) throw Error('Invalid '+label);
  return n;
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function request(path, token, body, attempt=0) {
  const url = new URL(path, API);
  if (url.origin !== API || url.username || url.password) throw Error('Invalid API endpoint');
  let response;
  try {
    response = await fetch(url, { method: body?'POST':'GET', headers: {
      authorization: 'Bearer '+token, accept:'application/vnd.github+json', 'x-github-api-version':'2022-11-28',
      'content-type':'application/json', 'user-agent':'profile-maintenance'
    }, body:body?JSON.stringify(body):undefined, redirect:'error', signal:AbortSignal.timeout(20000) });
  } catch (e) {
    if (attempt<2) { await sleep(1000*2**attempt); return request(path,token,body,attempt+1); }
    throw Error('GitHub API connection failed');
  }
  if (!response.ok) {
    const retry = response.status===429 || response.status>=500 || (response.status===403 && response.headers.has('retry-after'));
    if (retry && attempt<2) {
      const seconds = Number(response.headers.get('retry-after') || 2**attempt);
      await sleep(Math.min(60, Number.isFinite(seconds)?seconds:2**attempt)*1000);
      return request(path,token,body,attempt+1);
    }
    throw Error('GitHub API HTTP '+response.status);
  }
  const data = await response.json();
  if (data.errors) throw Error('GitHub GraphQL response includes errors');
  return data;
}
export function writeSvg(file, svg) {
  if (!/^<svg\s/.test(svg) || !svg.trimEnd().endsWith('</svg>')) throw Error('Invalid SVG envelope');
  if (/<(?:script|foreignObject|iframe|image|use)\b|\son\w+\s*=|<!DOCTYPE|<!ENTITY|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg)) throw Error('Unsafe SVG');
  const tmp = file+'.tmp';
  writeFileSync(tmp, svg, 'utf8');
  renameSync(tmp, file);
}
export const bgDefs = '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#080d18"/><stop offset="1" stop-color="#0b1120"/></linearGradient><linearGradient id="rule"><stop stop-color="#5eead4" stop-opacity="0"/><stop offset=".5" stop-color="#5eead4" stop-opacity=".6"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></linearGradient></defs>';
export const panel = (w,h) => `<rect width="${w}" height="${h}" rx="16" fill="url(#bg)"/><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="16" fill="none" stroke="#5eead4" stroke-opacity=".14"/>`;
