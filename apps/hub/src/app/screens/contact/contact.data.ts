import { IconName } from '../../shared/components/icon/icon-paths.constant';

export interface ContactChannel {
  id: 'email' | 'linkedin' | 'github';
  name: string;
  /** Address or user name, as shown. */
  value: string;
  href: string;
  icon: IconName;
  /** What opening the row does. */
  action: string;
  /** Opens in a new tab. */
  external: boolean;
}

export const EMAIL = 'stevan1533@gmail.com';

/** The channels already on the site, in this order. */
export const CHANNELS: ContactChannel[] = [
  {
    id: 'email',
    name: 'Email',
    value: EMAIL,
    href: `mailto:${EMAIL}`,
    icon: 'mail',
    action: 'Write',
    external: false,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    value: 'Amin E. Barbosa V.',
    href: 'https://www.linkedin.com/in/amin-e-barbosa-v-b5881a244',
    icon: 'linkedin',
    action: 'Open',
    external: true,
  },
  {
    id: 'github',
    name: 'GitHub',
    value: '@MacheroKiller',
    href: 'https://github.com/MacheroKiller',
    icon: 'github',
    action: 'Open',
    external: true,
  },
];
