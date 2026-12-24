import { Component } from '@angular/core';
import { MISSIONS } from './missions.data';

/** MISSIONS tab: work history, as already published on the site. */
@Component({
  selector: 'app-missions',
  templateUrl: './missions.component.html',
  styleUrl: './missions.component.scss',
})
export class MissionsComponent {
  protected readonly missions = MISSIONS;
}
