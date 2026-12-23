import { Route } from '@angular/router';
import { legacyAnchorGuard } from './core/legacy-anchor.guard';
import { screenLeaveGuard } from './core/screen-transition.service';
import { Home } from './screens/home/home';

// Home se carga de inmediato; el resto de pantallas, bajo demanda (y se
// precargan cuando el navegador queda libre). El `title` de cada ruta lo
// completa HubTitleStrategy. Todas cuelgan de una ruta sin componente cuyo
// guard deja salir la pantalla actual antes de mostrar la siguiente.
export const appRoutes: Route[] = [
  {
    path: '',
    canActivateChild: [screenLeaveGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: Home,
        canActivate: [legacyAnchorGuard],
        data: { screen: 'home' },
      },
      {
        path: 'about',
        title: 'About',
        data: { screen: 'about' },
        loadComponent: () =>
          import('./screens/about/about').then((m) => m.AboutScreen),
      },
      {
        path: 'experience',
        title: 'Experience',
        data: { screen: 'experience' },
        loadComponent: () =>
          import('./screens/experience/experience').then(
            (m) => m.ExperienceScreen,
          ),
      },
      {
        // Con hijos para poder añadir después `registry/:slug` (página por
        // proyecto) sin reorganizar las rutas.
        path: 'registry',
        data: { screen: 'registry' },
        children: [
          {
            path: '',
            title: 'Registry',
            loadComponent: () =>
              import('./screens/registry/registry').then(
                (m) => m.RegistryScreen,
              ),
          },
        ],
      },
      {
        path: 'contact',
        title: 'Contact',
        data: { screen: 'contact' },
        loadComponent: () =>
          import('./screens/contact/contact').then((m) => m.ContactScreen),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
