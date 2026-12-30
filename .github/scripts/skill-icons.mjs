import { readFileSync } from 'node:fs';
import { isMain, writeSvg } from './common.mjs';

// One image request per category. Keep the original licensed icons in assets/icons.
const groups = {
  languages: ['Python-Dark', 'CS', 'Java-Dark', 'JavaScript', 'TypeScript', 'PHP-Dark', 'HTML', 'CSS'],
  ml: ['PyTorch-Dark', 'TensorFlow-Dark'],
  web: ['Supabase-Dark', 'React-Dark', 'Vite-Dark', 'TailwindCSS-Dark', 'DotNet', 'PostgreSQL-Dark', 'MySQL-Dark'],
  tools: ['Git', 'Github-Dark', 'Docker', 'Vercel-Dark', 'Linux-Dark']
};

export function* skillRows() {
  const size = 48, gap = 6;
  for (const [group, names] of Object.entries(groups)) {
    const width = names.length * (size + gap) - gap;
    const icons = names.map((name, i) => {
      const source = readFileSync(`assets/icons/${name}.svg`, 'utf8').trim();
      const label = name.replace(/-Dark$/, '').replace(/^CS$/, 'C#').replace(/^DotNet$/, '.NET').replace(/^Github$/, 'GitHub');
      return source.replace(/^<svg\b[^>]*>/, tag => {
        const scaled = tag.replace(/ (width|height)="\d+"/g, ` $1="${size}"`);
        return scaled.slice(0, -1) + ` x="${i * (size + gap)}"><title>${label}</title>`;
      });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}" viewBox="0 0 ${width} ${size}">\n${icons.join('\n')}\n</svg>\n`;
    yield [`assets/skills-${group}.svg`, svg];
  }
}

if (isMain(import.meta.url)) {
  for (const [file, svg] of skillRows()) writeSvg(file, svg);
}
