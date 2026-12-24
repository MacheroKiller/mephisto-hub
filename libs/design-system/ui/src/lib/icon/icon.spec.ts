import { TestBed } from '@angular/core/testing';
import { Icon } from './icon';
import { provideIcons } from './icon.provider';

function render(name: string, size?: number): HTMLElement {
  TestBed.configureTestingModule({
    providers: [
      provideIcons({
        symbol: { path: 'M1 1Z' },
        logo: { path: 'M2 2Z', viewBox: '0 0 24 24' },
      }),
    ],
  });
  const fixture = TestBed.createComponent(Icon);
  fixture.componentRef.setInput('name', name);
  fixture.componentRef.setInput('size', size);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Icon', () => {
  it('draws a Material Symbol on the first render', () => {
    const svg = render('symbol').querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 -960 960 960');
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M1 1Z');
  });

  it('keeps the viewBox of an icon that has its own', () => {
    const svg = render('logo').querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
  });

  it('is decorative and takes its size', () => {
    const icon = render('symbol', 16);
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.style.width).toBe('16px');
    expect(icon.style.height).toBe('16px');
  });

  it('names the icon that was not registered', () => {
    expect(() => render('nope')).toThrow('Icon "nope" is not registered');
  });
});
