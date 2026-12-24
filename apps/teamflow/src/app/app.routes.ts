import { Route } from '@angular/router';
import { Board } from './features/board/board';
import { authGuard } from './core/auth/auth.guard';
import { guestGuard } from './core/auth/guest.guard';
import { Login } from './features/login/login';
import { AuthenticatedLayout } from './core/layout/authenticated-layout';

export const appRoutes: Route[] = [
  { path: 'login', component: Login, canActivate: [guestGuard] },
  {
    path: '',
    component: AuthenticatedLayout,
    canActivate: [authGuard],
    children: [{ path: '', component: Board }],
  },
  { path: '**', redirectTo: '' },
];
