#!/usr/bin/env bun
/**
 * Genera las imágenes del Hub a partir de los originales de apps/hub/art-src/.
 *
 *   bun run hub:art                  genera public/images/art, art.generated.ts
 *                                    y la precarga del fondo en index.html
 *   bun run hub:art --preview <dir>  solo recorta los personajes y deja hojas
 *                                    de revisión (sobre rojo y negro) en <dir>
 *
 * Se ejecuta a mano: el build de Docker/CI no tiene ImageMagick ni avifenc,
 * así que el resultado (imágenes, art.generated.ts e index.html) se versiona.
 *
 * Siempre parte de los originales, se puede repetir y avisa de los archivos
 * que falten sin fallar. Nunca amplía una imagen por encima de su tamaño.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, relative } from 'node:path';
import { CHARACTER_FRAMES } from '../../apps/hub/src/app/art/art.config';
import { BACKGROUND_SIZES } from '../../apps/hub/src/app/art/art.model';
import { characterSources } from '../../apps/hub/src/app/art/character-sources';
import { SCREENS } from '../../apps/hub/src/app/core/screens';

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
const CHARACTER_WIDTHS = [480, 800]; // + el ancho original
const PROJECT_WIDTHS = [400, 800];

/**
 * Ajustes por personaje:
 * - `neutralEdge`: en los píxeles semitransparentes del borde, el verde que
 *   queda por debajo de R y B se sube al menor de los dos. Evita el filo
 *   morado que deja quitar el verde en el contorno oscuro del dibujo.
 * - `erode`: píxeles que se recorta el contorno del alfa si aún queda halo.
 *   Adelgaza el contorno negro del dibujo, así que solo como último recurso.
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

// ── Utilidades ──────────────────────────────────────────────────────────

function run(cmd: string[], stdin?: Uint8Array): Buffer {
  const result = Bun.spawnSync(cmd, { stdin: stdin ?? 'ignore', stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    throw new Error(`${cmd[0]} falló (${result.exitCode}): ${result.stderr.toString().trim()}`);
  }
  return result.stdout;
}

function requireTools(): void {
  for (const tool of ['magick', 'avifenc']) {
    if (!Bun.which(tool)) {
      console.error(`✖ Falta "${tool}". Instálalo para generar las imágenes (no es parte del build).`);
      process.exit(1);
    }
  }
}

/** Primer original con ese nombre en WebP o PNG. */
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

/** Anchos a generar: los de la lista que no superen el original. */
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

// ── Recorte del fondo verde ─────────────────────────────────────────────

/**
 * Quita el fondo verde (#00FF00) con alfa suave y elimina el verde mezclado
 * en los bordes (cabello), en lugar de un umbral duro que deja halo.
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

    // color = (pixel − (1 − alfa) × verde) / alfa, con verde = (0, 255, 0)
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
  // Recorta el espacio vacío alrededor del personaje.
  run(['magick', raw, ...erodeArgs, '-trim', '+repage', `png32:${outPng}`]);
  rmSync(raw, { force: true });
}

// ── Codificación ────────────────────────────────────────────────────────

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

// ── Modo revisión ───────────────────────────────────────────────────────

function preview(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const id of CHARACTERS) {
    const source = findSource(SRC, id);
    if (!source) {
      console.warn(`⚠ Falta art-src/${id}.webp|png: se omite.`);
      continue;
    }
    const cut = join(dir, `${id}-cutout.png`);
    removeGreen(source, cut, CHARACTER_OPTIONS[id]);
    const { width, height } = size(cut);

    // Hoja: personaje completo sobre rojo y negro, y el tercio superior
    // (cabello y cuernos) ampliado al doble para ver el borde.
    const full = (bg: string) => ['(', '-size', `${width}x${height}`, `xc:${bg}`, cut, '-composite', '-resize', 'x900', ')'];
    const zoom = (bg: string) => ['(', '-size', `${width}x${height}`, `xc:${bg}`, cut, '-composite',
      '-gravity', 'north', '-crop', `100%x34%+0+0`, '+repage', '-resize', '200%', '-resize', '900x', ')'];
    run(['magick', ...full(RED), ...full(INK), '+append', join(dir, `${id}-sheet.png`)]);
    run(['magick', ...zoom(RED), ...zoom(INK), '+append', join(dir, `${id}-edge.png`)]);
    console.log(`✔ ${id}: ${size(source).width}×${size(source).height} → recorte ${width}×${height}`);
  }
}

// ── Generación ──────────────────────────────────────────────────────────

function build(): void {
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(join(OUT_DIR, 'projects'), { recursive: true });

  const art: { background: GeneratedImage | null; characters: Record<string, GeneratedImage>; projects: Record<string, GeneratedImage> } =
    { background: null, characters: {}, projects: {} };
  const report: string[] = [];

  // Fondo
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
    console.warn('⚠ Falta art-src/background.webp|png: las pantallas usarán el fondo provisional.');
  }

  // Personajes
  for (const id of CHARACTERS) {
    const source = findSource(SRC, id);
    if (!source) {
      console.warn(`⚠ Falta art-src/${id}.webp|png: se mostrará la silueta temporal.`);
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

  // Capturas de proyectos: art-src/projects/<slug>.png|webp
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
  if (!projectFiles.length) console.warn('⚠ No hay capturas en art-src/projects/: las tarjetas usarán iniciales.');

  writeGenerated(art);
  writePreload(art.background, art.characters);

  for (const file of report) {
    console.log(`  ${relative(HUB, file).padEnd(44)} ${(Bun.file(file).size / 1024).toFixed(1).padStart(7)} KB`);
  }
  console.log(`✔ ${report.length} archivos en ${relative(ROOT, OUT_DIR)}`);
}

function writeGenerated(art: object): void {
  writeFileSync(
    GENERATED_TS,
    `// Generado por \`bun run hub:art\`. No editar a mano.\n` +
      `import { GeneratedArt } from './art.model';\n\n` +
      `export const GENERATED_ART: GeneratedArt = ${JSON.stringify(art, null, 2)};\n`,
  );
}

/**
 * Precargas de index.html, que es el mismo para todas las rutas:
 * - el fondo, con un <link> fijo;
 * - el personaje solo de la ruta que se abre, con un script mínimo que lee
 *   la URL (es el LCP de cada pantalla y Angular lo pintaría tarde).
 * srcset, tipo y `sizes` son idénticos a los de la página, con el mismo ?v=,
 * para que nada se descargue dos veces.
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
    console.warn(`⚠ index.html no tiene los marcadores ${start} … ${end}: no se actualizó la precarga.`);
    return;
  }
  const srcset = background
    ? background.widths.map((w) => `${background.base}-${w}.avif?v=${background.hash} ${w}w`).join(', ')
    : '';
  const link = background
    ? `\n    <link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="${srcset}" imagesizes="${BACKGROUND_SIZES}" />`
    : '';

  // Home solo usa su personaje aparte si también existe el fondo compartido.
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

// ── Entrada ─────────────────────────────────────────────────────────────

requireTools();
const previewAt = process.argv.indexOf('--preview');
if (previewAt >= 0) {
  const dir = process.argv[previewAt + 1];
  if (!dir) {
    console.error('Uso: bun run hub:art --preview <carpeta>');
    process.exit(1);
  }
  preview(dir);
} else {
  build();
}
