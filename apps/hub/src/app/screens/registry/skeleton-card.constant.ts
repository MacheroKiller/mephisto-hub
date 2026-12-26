import { ProjectCardData } from './project-card.model';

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
  statusLabel: 'loading',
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
  narrowCapture: null,
};
