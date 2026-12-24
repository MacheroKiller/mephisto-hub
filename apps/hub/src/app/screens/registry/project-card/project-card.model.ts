import { GENERATED_ART } from '../../../art/art.generated';
import { GeneratedImage } from '../../../art/art.model';
import { ProjectManifest } from '../../../core/models/project-manifest.model';

export interface ProjectLink {
  label: string;
  url: string;
}

/** A project as the card shows it: missing fields are null or empty. */
export interface ProjectCardData {
  id: string;
  name: string;
  initials: string;
  tagline: string | null;
  status: string | null;
  categories: string[];
  stack: string[];
  links: ProjectLink[];
  /** From art-src/projects/<id>.png|webp, if there is one. */
  capture: GeneratedImage | null;
}

/**
 * Stand-in for the loading skeleton: never shown as text (the card is inert
 * and its text transparent), it only gives the placeholder the size and
 * layout of a typical card at each viewport.
 */
export const SKELETON_CARD: ProjectCardData = {
  id: 'skeleton',
  name: 'Loading',
  initials: '',
  tagline: 'Loading the project details for this card, one moment please.',
  status: 'loading',
  // Values are unique (the template tracks them) and as long as 'Loading',
  // so in the monospace tags the placeholder keeps the same size.
  categories: ['loading', 'pending'],
  stack: ['Loading', 'Pending', 'Waiting', 'Syncing', 'Reading', 'Parsing', 'Running'],
  links: [
    { label: 'Loading', url: '#demo' },
    { label: 'Loading', url: '#source' },
    { label: 'Loading more', url: '#backend' },
  ],
  capture: null,
};

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(text).filter((item): item is string => !!item) : [];

const url = (value: unknown): string | null => {
  const candidate = text(value);
  return candidate && /^https?:\/\//i.test(candidate) ? candidate : null;
};

/** The demo is this site itself (the Hub's own card): no link to where we are. */
const isOwnOrigin = (href: string): boolean => {
  try {
    return new URL(href).origin === location.origin;
  } catch {
    return false;
  }
};

/** "Mephisto Hub" → MH, "TeamFlow" → TF, "stark-bot" → SB. */
export function initials(name: string): string {
  let words = name.split(/[\s_-]+/).filter(Boolean);
  if (words.length === 1) words = name.match(/[A-Z][a-z0-9]*|[a-z0-9]+/g) ?? [name];
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export function toProjectCard(manifest: ProjectManifest): ProjectCardData | null {
  const id = text(manifest.id);
  const name = text(manifest.name) ?? id;
  if (!id || !name) return null;

  const demo = url(manifest.demoUrl);
  const links: ProjectLink[] = [
    { label: 'Live demo', url: demo && !isOwnOrigin(demo) ? demo : null },
    { label: 'Source', url: url(manifest.repoUrl) },
    { label: 'Backend source', url: url(manifest.backendRepoUrl) },
    { label: 'Docs', url: url(manifest.docsUrl) },
  ].filter((link): link is ProjectLink => !!link.url);

  return {
    id,
    name,
    initials: initials(name),
    tagline: text(manifest.tagline),
    status: text(manifest.status)?.toLowerCase() ?? null,
    categories: list(manifest.category).map((category) => category.replace(/[-_]+/g, ' ')),
    stack: list(manifest.stack),
    links,
    capture: GENERATED_ART.projects[id] ?? null,
  };
}
