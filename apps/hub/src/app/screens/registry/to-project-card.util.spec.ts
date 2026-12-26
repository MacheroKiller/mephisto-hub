import { ProjectManifest } from '../../core/models/project-manifest.model';
import { toProjectCard } from './to-project-card.util';

/** A project with only a repository: no demo, no backend and no picture. */
const MANIFEST: ProjectManifest = {
  id: 'some-tool',
  name: 'some-tool',
  tagline: 'It does one thing.',
  status: 'in-progress',
  category: ['developer-hub'],
  stack: ['Python'],
  demoUrl: null,
  repoUrl: 'https://github.com/someone/some-tool',
  backendRepoUrl: null,
  docsUrl: null,
  accentColor: '#ffffff',
  coverImage: null,
  screenshots: [],
  problem: null,
  architectureDiagram: null,
  featured: false,
  order: 0,
};

describe('toProjectCard', () => {
  it('links only to what exists, and shows the initials without a picture', () => {
    const card = toProjectCard(MANIFEST);
    expect(card?.links).toEqual([{ label: 'Source', url: MANIFEST.repoUrl }]);
    expect(card?.capture).toBeNull();
    expect(card?.narrowCapture).toBeNull();
    expect(card?.initials).toBe('ST');
  });

  it('writes the status and the categories without dashes', () => {
    const card = toProjectCard(MANIFEST);
    expect(card?.status).toBe('in-progress');
    expect(card?.statusLabel).toBe('in progress');
    expect(card?.categories).toEqual(['developer hub']);
  });

  it('uses the narrow picture of a project that has one', () => {
    expect(toProjectCard({ ...MANIFEST, id: 'teamflow' })?.narrowCapture).not.toBeNull();
    expect(toProjectCard({ ...MANIFEST, id: 'mephisto-hub' })?.narrowCapture).toBeNull();
  });
});
