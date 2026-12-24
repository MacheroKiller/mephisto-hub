import { Route } from '@angular/router';
import { legacyAnchorGuard } from './core/guards/legacy-anchor.guard';
import { screenLeaveGuard } from './core/guards/screen-leave.guard';
import { HomeScreen } from './screens/home/home.screen';

// Home loads eagerly; the other screens load on demand (and are preloaded
// once the browser is idle). HubTitleStrategy completes each route's `title`.
// All of them hang from a componentless route whose guard lets the current
// screen exit before the next one shows.
export const appRoutes: Route[] = [
  {
    path: '',
    canActivateChild: [screenLeaveGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: HomeScreen,
        canActivate: [legacyAnchorGuard],
        data: { screen: 'home' },
      },
      {
        path: 'about',
        title: 'About',
        data: { screen: 'about' },
        loadComponent: () =>
          import('./screens/about/about.screen').then((m) => m.AboutScreen),
      },
      {
        path: 'experience',
        title: 'Experience',
        data: { screen: 'experience' },
        loadComponent: () =>
          import('./screens/experience/experience.screen').then(
            (m) => m.ExperienceScreen,
          ),
      },
      {
        // Has children so `registry/:slug` (a page per project) can be added
        // later without reorganising the routes.
        path: 'registry',
        data: { screen: 'registry' },
        children: [
          {
            path: '',
            title: 'Registry',
            loadComponent: () =>
              import('./screens/registry/registry.screen').then(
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
          import('./screens/contact/contact.screen').then((m) => m.ContactScreen),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
