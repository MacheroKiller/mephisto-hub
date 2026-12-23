// ARSENAL content: what each technology is used for and where. No levels,
// percentages or bars on purpose. `usedIn` holds project names as the user
// knows them; only those the projects API returns link to Registry.

export type ArsenalTier = 'main' | 'support' | 'training';

export interface ArsenalItem {
  name: string;
  tier: ArsenalTier;
  /** What it is used for. */
  usage: string;
  /** Where it is used: project names. */
  usedIn: readonly string[];
}

export const ARSENAL_TIERS: readonly { tier: ArsenalTier; label: string }[] = [
  { tier: 'main', label: 'Main' },
  { tier: 'support', label: 'Support' },
  { tier: 'training', label: 'Training' },
];

export const ARSENAL: readonly ArsenalItem[] = [
  {
    name: 'Angular',
    tier: 'main',
    usage: 'Component libraries and web interfaces.',
    usedIn: ['UIS', 'Mephisto Hub', 'TeamFlow'],
  },
  {
    name: 'TypeScript',
    tier: 'main',
    usage: 'Typed front-end code.',
    usedIn: ['UIS', 'Mephisto Hub', 'TeamFlow'],
  },
  {
    name: 'Java / Spring Boot',
    tier: 'main',
    usage: 'REST APIs and business logic.',
    usedIn: ['UIS', 'Mephisto Hub', 'TeamFlow'],
  },
  {
    name: 'Oracle / PL/SQL',
    tier: 'main',
    usage: 'Queries and stored procedures.',
    usedIn: ['UIS'],
  },
  {
    name: 'PostgreSQL',
    tier: 'support',
    usage: 'Relational data with versioned migrations.',
    usedIn: ['Mephisto Hub', 'TeamFlow'],
  },
  {
    name: 'Docker',
    tier: 'support',
    usage: 'Container images and deployment on a Raspberry Pi.',
    usedIn: ['Mephisto Hub', 'TeamFlow'],
  },
  {
    name: 'GitHub Actions',
    tier: 'support',
    usage: 'Automated tests, builds and deploys.',
    usedIn: ['Mephisto Hub', 'TeamFlow', 'stark-bot'],
  },
  {
    name: 'Prometheus / Grafana',
    tier: 'support',
    usage: 'Service monitoring and alerts.',
    usedIn: ['Mephisto Hub', 'TeamFlow'],
  },
  {
    name: 'Bun / MongoDB',
    tier: 'support',
    usage: 'WhatsApp bot.',
    usedIn: ['stark-bot'],
  },
  {
    name: 'Python',
    tier: 'support',
    usage: 'Sprint reports with a local LLM.',
    usedIn: ['sprint-reporter'],
  },
  {
    name: 'Rust',
    tier: 'training',
    usage: 'Release tracker with Telegram notifications.',
    usedIn: ['Shiori'],
  },
];
