import { Route } from '@angular/router';
import { BoardScreen } from './screens/board/board.screen';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { LoginScreen } from './screens/login/login.screen';
import { AuthenticatedLayout } from './core/layout/authenticated-layout';

export const appRoutes: Route[] = [
  { path: 'login', component: LoginScreen, canActivate: [guestGuard] },
  {
    path: '',
    component: AuthenticatedLayout,
    canActivate: [authGuard],
    children: [{ path: '', component: BoardScreen }],
  },
  { path: '**', redirectTo: '' },
];
