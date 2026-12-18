import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HeroMenu } from './hero-menu/hero-menu';

@Component({
  selector: 'app-hero',
  imports: [HeroMenu],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hero {}
