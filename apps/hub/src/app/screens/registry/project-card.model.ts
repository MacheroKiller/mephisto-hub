import { GeneratedImage } from '../../art/art.model';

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
  statusLabel: string | null;
  categories: string[];
  stack: string[];
  links: ProjectLink[];
  /** From art-src/projects/<id>.png|webp, if there is one. */
  capture: GeneratedImage | null;
  /** From art-src/projects/<id>-narrow: for the card laid out sideways. */
  narrowCapture: GeneratedImage | null;
}
