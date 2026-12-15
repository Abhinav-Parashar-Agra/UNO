/**
 * Renders the WILD FLIP app icon set from the source SVG.
 * Run with: npm run icons
 */
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'public', 'favicon.svg');
const outDir = path.join(root, 'public', 'icons');

const svg = await readFile(source, 'utf8');
const maskable = svg.replace('rx="114"', 'rx="0"');
const background = '#FFE9A8';

await mkdir(outDir, { recursive: true });

const jobs = [
  { file: 'icon-192.png', source: svg, size: 192 },
  { file: 'icon-512.png', source: svg, size: 512 },
  { file: 'icon-maskable-512.png', source: maskable, size: 512 },
  { file: 'apple-touch-icon.png', source: maskable, size: 180 },
];

await Promise.all(
  jobs.map(({ file, source: markup, size }) =>
    sharp(Buffer.from(markup))
      .resize(size, size)
      .flatten({ background })
      .png({ compressionLevel: 9 })
      .toFile(path.join(outDir, file)),
  ),
);

console.log(`Generated ${jobs.length} icons in public/icons`);
