import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../auth/service/auth.service';
import { AuthenticatedLayout } from './authenticated-layout';

describe('AuthenticatedLayout', () => {
  it('logs out', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const logout = vi
      .spyOn(TestBed.inject(AuthService), 'logout')
      .mockReturnValue();
    const fixture = TestBed.createComponent(AuthenticatedLayout);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('.layout__logout')?.click();

    expect(logout).toHaveBeenCalledOnce();
  });
});
