import { inject } from '@angular/core';
import { CanActivateChildFn } from '@angular/router';
import { ScreenTransitionService } from '../services/screen-transition/screen-transition.service';

/** Holds each screen change until the current content has exited. */
export const screenLeaveGuard: CanActivateChildFn = () =>
  inject(ScreenTransitionService).leave();
