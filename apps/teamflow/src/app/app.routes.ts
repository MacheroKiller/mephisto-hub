import { Route } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { AuthenticatedLayout } from './core/layout/authenticated-layout';
import { BoardScreen } from './screens/board/board.screen';

export const appRoutes: Route[] = [
  {
    path: 'login',
    title: 'Log in · TeamFlow',
    loadComponent: () =>
      import('./screens/login/login.screen').then((m) => m.LoginScreen),
    canActivate: [guestGuard],
  },
  {
    path: '',
    component: AuthenticatedLayout,
    canActivate: [authGuard],
    children: [{ path: '', title: 'Board · TeamFlow', component: BoardScreen }],
  },
  { path: '**', redirectTo: '' },
];
