import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../../core/constants/icons.constant';
import { Avatar } from './avatar';

function avatarOf(displayName?: string): HTMLElement {
  TestBed.configureTestingModule({ providers: [provideIcons(TEAMFLOW_ICONS)] });
  const fixture = TestBed.createComponent(Avatar);
  if (displayName) {
    fixture.componentRef.setInput('user', {
      id: 1,
      username: 'x',
      displayName,
    });
  }
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('Avatar', () => {
  it.each([
    ['Maya Chen', 'MC'],
    ['Ana María de la Cruz', 'AC'],
    ['stevan1533', 'ST'],
    ['tomas.okafor', 'TO'],
    ['X', 'X'],
  ])('shows %s as %s', (name, initials) => {
    const avatar = avatarOf(name);
    expect(avatar.textContent?.trim()).toBe(initials);
    expect(avatar.getAttribute('aria-label')).toBe(name);
  });

  it('says that nobody is assigned', () => {
    const avatar = avatarOf();
    expect(avatar.getAttribute('aria-label')).toBe('Unassigned');
    expect(avatar.querySelector('svg')).not.toBeNull();
  });
});
