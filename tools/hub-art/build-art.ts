#!/usr/bin/env bun
/**
 * Builds the Hub artwork from the originals in apps/hub/art-src/.
 *
 *   bun run hub:art                  writes public/images/art, art.generated.ts
 *                                    and the preloads in index.html
 *   bun run hub:art --preview <dir>  only cuts out the characters and writes
 *                                    review sheets (on red and black) to <dir>
 *
 * Run by hand: the Docker/CI build has neither ImageMagick nor avifenc, so the
 * output (images, art.generated.ts and index.html) is committed.
 *
 * It always starts from the originals, can be re-run, and warns about missing
 * files without failing. It never upscales an image past its original size.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, relative } from 'node:path';
import { CHARACTER_FRAMES } from '../../apps/hub/src/app/art/art.config';
import { BACKGROUND_SIZES } from '../../apps/hub/src/app/art/art.model';
import { characterSources } from '../../apps/hub/src/app/art/character-sources.util';
import { SCREENS } from '../../apps/hub/src/app/core/config/screens.config';

const ROOT = join(import.meta.dir, '..', '..');
const HUB = join(ROOT, 'apps', 'hub');
const SRC = join(HUB, 'art-src');
const PUBLIC = join(HUB, 'public');
const OUT_DIR = join(PUBLIC, 'images', 'art');
const GENERATED_TS = join(HUB, 'src', 'app', 'art', 'art.generated.ts');
const INDEX_HTML = join(HUB, 'src', 'index.html');

const CHARACTERS = ['home', 'about', 'experience', 'contact'] as const;
type CharacterId = (typeof CHARACTERS)[number];

const BACKGROUND_WIDTHS = [640, 1024, 1344, 1920];
const CHARACTER_WIDTHS = [480, 800]; // + the original width
const PROJECT_WIDTHS = [400, 800];

/**
 * Per-character settings:
 * - `neutralEdge`: on semi-transparent edge pixels, green that ends up below
 *   both R and B is raised to the smaller of the two. Avoids the purple fringe
 *   that removing green leaves on the drawing's dark outline.
 * - `erode`: pixels trimmed off the alpha edge if a halo remains. It thins
 *   the drawing's black outline, so use it only as a last resort.
 */
interface CharacterOptions {
  neutralEdge: boolean;
  erode: number;
}
const CHARACTER_OPTIONS: Record<CharacterId, CharacterOptions> = {
  home: { neutralEdge: true, erode: 0 },
  about: { neutralEdge: true, erode: 0 },
  experience: { neutralEdge: true, erode: 0 },
  contact: { neutralEdge: true, erode: 0 },
};


const RED = '#d3010e';
const INK = '#0b0b0d';

interface GeneratedImage {
  base: string;
  width: number;
  height: number;
  widths: number[];
  hash: string;
}

// ── Utilities ───────────────────────────────────────────────────────────

function run(cmd: string[], stdin?: Uint8Array): Buffer {
  const result = Bun.spawnSync(cmd, { stdin: stdin ?? 'ignore', stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    throw new Error(`${cmd[0]} failed (${result.exitCode}): ${result.stderr.toString().trim()}`);
  }
  return result.stdout;
}

function requireTools(): void {
  for (const tool of ['magick', 'avifenc']) {
    if (!Bun.which(tool)) {
      console.error(`✖ "${tool}" is missing. Install it to generate the images (it is not part of the build).`);
      process.exit(1);
    }
  }
}

/** First original with that name, as WebP or PNG. */
function findSource(dir: string, name: string): string | null {
  for (const ext of ['.webp', '.png']) {
    const file = join(dir, name + ext);
    if (existsSync(file)) return file;
  }
  return null;
}

function size(file: string): { width: number; height: number } {
  const [width, height] = run(['magick', 'identify', '-format', '%w %h', `${file}[0]`])
    .toString()
    .trim()
    .split(' ')
    .map(Number);
  return { width, height };
}

/** Widths to generate: those in the list that do not exceed the original. */
function widthsFor(list: number[], original: number, includeOriginal = false): number[] {
  const widths = list.filter((w) => w <= original);
  if (includeOriginal || widths.length === 0) widths.push(original);
  return [...new Set(widths)].sort((a, b) => a - b);
}

function shortHash(files: string[]): string {
  const hash = createHash('sha256');
  for (const file of files) hash.update(readFileSync(file));
  return hash.digest('hex').slice(0, 10);
}

// ── Green-screen removal ────────────────────────────────────────────────

/**
 * Removes the green (#00FF00) background with soft alpha and strips the green
 * blended into the edges (hair), instead of a hard threshold that leaves a halo.
 */
function removeGreen(source: string, outPng: string, { neutralEdge, erode }: CharacterOptions): void {
  const { width, height } = size(source);
  const rgb = run(['magick', `${source}[0]`, '-alpha', 'off', '-depth', '8', 'rgb:-']);
  const rgba = new Uint8Array(width * height * 4);

  for (let i = 0, o = 0; i < rgb.length; i += 3, o += 4) {
    const r = rgb[i];
    const g = rgb[i + 1];
    const b = rgb[i + 2];

    const excess = g - Math.max(r, b);
    let alpha = 1 - Math.min(Math.max((excess - 12) / 188, 0), 1);
    if (alpha < 0.04) alpha = 0;

    if (alpha === 0) {
      rgba.set([0, 0, 0, 0], o);
      continue;
    }

    // color = (pixel − (1 − alpha) × green) / alpha, with green = (0, 255, 0)
    const clamp = (v: number) => Math.min(Math.max(Math.round(v), 0), 255);
    const nr = clamp(r / alpha);
    const nb = clamp(b / alpha);
    let ng = clamp((g - (1 - alpha) * 255) / alpha);
    ng = Math.min(ng, Math.max(nr, nb));
    if (neutralEdge && alpha < 1) ng = Math.max(ng, Math.min(nr, nb));

    rgba[o] = nr;
    rgba[o + 1] = ng;
    rgba[o + 2] = nb;
    rgba[o + 3] = Math.round(alpha * 255);
  }

  const raw = join(tmpdir(), `hub-art-${process.pid}-${basename(outPng)}.png`);
  run(['magick', '-size', `${width}x${height}`, '-depth', '8', 'rgba:-', `png32:${raw}`], rgba);

  const erodeArgs =
    erode > 0
      ? ['(', '+clone', '-alpha', 'extract', '-morphology', 'Erode', `Disk:${erode}`, ')',
         '-compose', 'CopyOpacity', '-composite']
      : [];
  // Trims the empty space around the character.
  run(['magick', raw, ...erodeArgs, '-trim', '+repage', `png32:${outPng}`]);
  rmSync(raw, { force: true });
}

// ── Encoding ────────────────────────────────────────────────────────────

function encode(
  sourcePng: string,
  outBase: string,
  widths: number[],
  original: number,
  alpha: boolean,
): string[] {
  const files: string[] = [];
  for (const w of widths) {
    const resized = join(tmpdir(), `hub-art-${process.pid}-${basename(outBase)}-${w}.png`);
    const resize = w === original ? [] : ['-filter', 'Lanczos', '-resize', `${w}x`];
    run(['magick', sourcePng, ...resize, alpha ? 'png32:' + resized : 'png24:' + resized]);

    const webp = `${outBase}-${w}.webp`;
    run(['magick', resized, '-quality', '82', '-define', 'webp:method=6',
      ...(alpha ? ['-define', 'webp:alpha-quality=90'] : []), webp]);

    const avif = `${outBase}-${w}.avif`;
    run(['avifenc', '-q', alpha ? '60' : '50', ...(alpha ? ['--qalpha', '90'] : []),
      '-s', '4', resized, avif]);

    rmSync(resized, { force: true });
    files.push(avif, webp);
  }
  return files;
}

function publicPath(outBase: string): string {
  return relative(PUBLIC, outBase).split('\\').join('/');
}

// ── Review mode ─────────────────────────────────────────────────────────

function preview(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const id of CHARACTERS) {
    const source = findSource(SRC, id);
    if (!source) {
      console.warn(`⚠ art-src/${id}.webp|png is missing: skipped.`);
      continue;
    }
    const cut = join(dir, `${id}-cutout.png`);
    removeGreen(source, cut, CHARACTER_OPTIONS[id]);
    const { width, height } = size(cut);

    // Sheet: the full character on red and on black, plus the top third
    // (hair and horns) at 2x to inspect the edge.
    const full = (bg: string) => ['(', '-size', `${width}x${height}`, `xc:${bg}`, cut, '-composite', '-resize', 'x900', ')'];
    const zoom = (bg: string) => ['(', '-size', `${width}x${height}`, `xc:${bg}`, cut, '-composite',
      '-gravity', 'north', '-crop', `100%x34%+0+0`, '+repage', '-resize', '200%', '-resize', '900x', ')'];
    run(['magick', ...full(RED), ...full(INK), '+append', join(dir, `${id}-sheet.png`)]);
    run(['magick', ...zoom(RED), ...zoom(INK), '+append', join(dir, `${id}-edge.png`)]);
    console.log(`✔ ${id}: ${size(source).width}×${size(source).height} → cutout ${width}×${height}`);
  }
}

// ── Generation ──────────────────────────────────────────────────────────

function build(): void {
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(join(OUT_DIR, 'projects'), { recursive: true });

  const art: { background: GeneratedImage | null; characters: Record<string, GeneratedImage>; projects: Record<string, GeneratedImage> } =
    { background: null, characters: {}, projects: {} };
  const report: string[] = [];

  // Background
  const bgSource = findSource(SRC, 'background');
  if (bgSource) {
    const { width, height } = size(bgSource);
    const widths = widthsFor(BACKGROUND_WIDTHS, width);
    const flat = join(tmpdir(), `hub-art-${process.pid}-background.png`);
    run(['magick', `${bgSource}[0]`, '-alpha', 'off', `png24:${flat}`]);
    const base = join(OUT_DIR, 'background');
    const files = encode(flat, base, widths, width, false);
    rmSync(flat, { force: true });
    art.background = { base: publicPath(base), width, height, widths, hash: shortHash(files) };
    report.push(...files);
  } else {
    console.warn('⚠ art-src/background.webp|png is missing: screens will use the provisional background.');
  }

  // Characters
  for (const id of CHARACTERS) {
    const source = findSource(SRC, id);
    if (!source) {
      console.warn(`⚠ art-src/${id}.webp|png is missing: the placeholder silhouette will be shown.`);
      continue;
    }
    const cut = join(tmpdir(), `hub-art-${process.pid}-${id}-cutout.png`);
    removeGreen(source, cut, CHARACTER_OPTIONS[id]);
    const { width, height } = size(cut);
    const widths = widthsFor(CHARACTER_WIDTHS, width, true);
    const base = join(OUT_DIR, id);
    const files = encode(cut, base, widths, width, true);
    rmSync(cut, { force: true });
    art.characters[id] = { base: publicPath(base), width, height, widths, hash: shortHash(files) };
    report.push(...files);
  }

  // Project captures: art-src/projects/<id>.png|webp, <id> being the project
  // id from /api/projects (the frontend looks captures up by that id).
  const projectsDir = join(SRC, 'projects');
  const projectFiles = existsSync(projectsDir)
    ? readdirSync(projectsDir).filter((f) => ['.png', '.webp'].includes(extname(f).toLowerCase()))
    : [];
  for (const file of projectFiles) {
    const slug = basename(file, extname(file));
    const source = join(projectsDir, file);
    const { width, height } = size(source);
    const widths = widthsFor(PROJECT_WIDTHS, width);
    const flat = join(tmpdir(), `hub-art-${process.pid}-project-${slug}.png`);
    run(['magick', `${source}[0]`, '-alpha', 'off', `png24:${flat}`]);
    const base = join(OUT_DIR, 'projects', slug);
    const files = encode(flat, base, widths, width, false);
    rmSync(flat, { force: true });
    art.projects[slug] = { base: publicPath(base), width, height, widths, hash: shortHash(files) };
    report.push(...files);
  }
  if (!projectFiles.length) console.warn('⚠ No captures in art-src/projects/: cards will show initials.');

  writeGenerated(art);
  writePreload(art.background, art.characters);

  for (const file of report) {
    console.log(`  ${relative(HUB, file).padEnd(44)} ${(Bun.file(file).size / 1024).toFixed(1).padStart(7)} KB`);
  }
  console.log(`✔ ${report.length} files in ${relative(ROOT, OUT_DIR)}`);
}

function writeGenerated(art: object): void {
  writeFileSync(
    GENERATED_TS,
    `// Generated by \`bun run hub:art\`. Do not edit by hand.\n` +
      `import { GeneratedArt } from './art.model';\n\n` +
      `export const GENERATED_ART: GeneratedArt = ${JSON.stringify(art, null, 2)};\n`,
  );
}

/**
 * Preloads in index.html, which is the same for every route:
 * - the background, with a static <link>;
 * - only the opened route's character, through a tiny script that reads the
 *   URL (it is each screen's LCP and Angular would request it late).
 * srcset, type and `sizes` match the page exactly, same ?v= included, so
 * nothing is downloaded twice.
 */
function writePreload(
  background: GeneratedImage | null,
  characters: Record<string, GeneratedImage>,
): void {
  const start = '<!-- hub:art preload -->';
  const end = '<!-- /hub:art preload -->';
  const html = readFileSync(INDEX_HTML, 'utf8');
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  if (from < 0 || to < 0) {
    console.warn(`⚠ index.html has no ${start} … ${end} markers: preloads not updated.`);
    return;
  }
  const srcset = background
    ? background.widths.map((w) => `${background.base}-${w}.avif?v=${background.hash} ${w}w`).join(', ')
    : '';
  const link = background
    ? `\n    <link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="${srcset}" imagesizes="${BACKGROUND_SIZES}" />`
    : '';

  // Home only uses its separate character when the shared background exists too.
  const routes: Record<string, { s: string; z: string }> = {};
  for (const [id, frame] of Object.entries(CHARACTER_FRAMES)) {
    const image = characters[id];
    if (!image || (id === 'home' && !background)) continue;
    const sources = characterSources(image, frame);
    routes[SCREENS[frame.screen].path] = { s: sources.avif, z: sources.sizes };
  }
  const script = Object.keys(routes).length
    ? `\n    <script>(function(m){var a=m[location.pathname.replace(/\\/+$/,'')||'/'];if(!a)return;` +
      `var l=document.createElement('link');l.rel='preload';l.as='image';l.type='image/avif';` +
      `l.setAttribute('fetchpriority','high');l.setAttribute('imagesrcset',a.s);l.setAttribute('imagesizes',a.z);` +
      `document.head.appendChild(l)})(${JSON.stringify(routes)});</script>`
    : '';
  writeFileSync(INDEX_HTML, html.slice(0, from + start.length) + link + script + '\n    ' + html.slice(to));
}

// ── Entry point ─────────────────────────────────────────────────────────

requireTools();
const previewAt = process.argv.indexOf('--preview');
if (previewAt >= 0) {
  const dir = process.argv[previewAt + 1];
  if (!dir) {
    console.error('Usage: bun run hub:art --preview <dir>');
    process.exit(1);
  }
  preview(dir);
} else {
  build();
}
