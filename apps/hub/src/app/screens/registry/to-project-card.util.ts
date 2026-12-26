import { GENERATED_ART } from '../../art/art.generated';
import { ProjectManifest } from '../../core/models/project-manifest.model';
import { ProjectCardData, ProjectLink } from './project-card.model';

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(text).filter((item): item is string => !!item) : [];

const url = (value: unknown): string | null => {
  const candidate = text(value);
  return candidate && /^https?:\/\//i.test(candidate) ? candidate : null;
};

const withoutDashes = (value: string): string => value.replace(/[-_]+/g, ' ');

/** The demo is this site itself (the Hub's own card): no link to where we are. */
const isOwnOrigin = (href: string): boolean => {
  try {
    return new URL(href).origin === location.origin;
  } catch {
    return false;
  }
};

/** "Mephisto Hub" → MH, "TeamFlow" → TF, "stark-bot" → SB. */
function initials(name: string): string {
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

  const status = text(manifest.status)?.toLowerCase() ?? null;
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
    status,
    statusLabel: status && withoutDashes(status),
    categories: list(manifest.category).map(withoutDashes),
    stack: list(manifest.stack),
    links,
    capture: GENERATED_ART.projects[id] ?? null,
    narrowCapture: GENERATED_ART.projects[`${id}-narrow`] ?? null,
  };
}
