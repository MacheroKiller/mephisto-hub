import { Component } from '@angular/core';
import { MISSIONS } from './missions.data';

/** MISSIONS tab: work history, as already published on the site. */
@Component({
  selector: 'app-missions',
  templateUrl: './missions.html',
  styleUrl: './missions.scss',
})
export class Missions {
  protected readonly missions = MISSIONS.map((mission, index) => ({
    ...mission,
    code: `Mission ${String(index + 1).padStart(2, '0')}`,
  }));
}
