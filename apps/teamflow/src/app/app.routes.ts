import { Route } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

/** A story opens over the list it came from; a plain link, over the board. */
const STORY_ROUTE: Route = {
  path: 'stories/:storyId',
  title: 'Story · TeamFlow',
  loadComponent: () =>
    import('./screens/story/story.screen').then((m) => m.StoryScreen),
  canDeactivate: [unsavedChangesGuard],
};

/**
 * Nothing is in the first file: the login does not need the board, and the
 * board brings the code to drag cards.
 */
export const appRoutes: Route[] = [
  {
    path: 'login',
    title: 'Log in · TeamFlow',
    loadComponent: () =>
      import('./screens/login/login.screen').then((m) => m.LoginScreen),
    canActivate: [guestGuard],
  },
  {
    path: 'signup',
    title: 'Create your account · TeamFlow',
    loadComponent: () =>
      import('./screens/sign-up/sign-up.screen').then((m) => m.SignUpScreen),
    canActivate: [guestGuard],
  },
  {
    path: 'forgot-password',
    title: 'Change your password · TeamFlow',
    loadComponent: () =>
      import('./screens/forgot-password/forgot-password.screen').then(
        (m) => m.ForgotPasswordScreen,
      ),
    canActivate: [guestGuard],
  },
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/authenticated-layout').then(
        (m) => m.AuthenticatedLayout,
      ),
    canActivate: [authGuard],
    children: [
      {
        path: 'tokens',
        title: 'API tokens · TeamFlow',
        loadComponent: () =>
          import('./screens/tokens/tokens.screen').then((m) => m.TokensScreen),
      },
      {
        path: 'members',
        title: 'Members · TeamFlow',
        loadComponent: () =>
          import('./screens/members/members.screen').then(
            (m) => m.MembersScreen,
          ),
      },
      {
        path: 'backlog/archived',
        title: 'Archived stories · TeamFlow',
        loadComponent: () =>
          import('./screens/archived/archived.screen').then(
            (m) => m.ArchivedScreen,
          ),
      },
      {
        path: 'backlog',
        title: 'Backlog · TeamFlow',
        loadComponent: () =>
          import('./screens/backlog/backlog.screen').then(
            (m) => m.BacklogScreen,
          ),
        children: [STORY_ROUTE],
      },
      {
        path: 'sprints',
        title: 'Sprints · TeamFlow',
        loadComponent: () =>
          import('./screens/sprints/sprints.screen').then(
            (m) => m.SprintsScreen,
          ),
      },
      {
        path: 'sprints/:sprintId',
        title: 'Sprint · TeamFlow',
        loadComponent: () =>
          import('./screens/sprint/sprint.screen').then((m) => m.SprintScreen),
        children: [STORY_ROUTE],
      },
      {
        path: '',
        title: 'Board · TeamFlow',
        loadComponent: () =>
          import('./screens/board/board.screen').then((m) => m.BoardScreen),
        children: [STORY_ROUTE],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
