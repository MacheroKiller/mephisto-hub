import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type LetterVariant = 'paper' | 'ink' | 'red' | 'paper-red';

interface CutoutLetter {
  char: string;
  /** Position in the whole text: staggers the pop animation. */
  index: number;
  variant: LetterVariant;
  tilt: string;
  scale: number;
  alt: boolean;
}

// Fixed tables instead of Math.random(): each letter always gets the same
// cut-out, so the word does not "jump" between renders or visits.
const VARIANTS: LetterVariant[] = [
  'paper',
  'ink',
  'paper-red',
  'paper',
  'red',
  'ink',
  'paper',
  'paper-red',
  'ink',
  'red',
];
const TILTS = [-6, 4, -2, 7, -5, 3, -8, 5, -3, 6];
const SCALES = [1, 0.88, 1.06, 0.94, 1.1, 0.9];

/**
 * A word in cut-out letters. Screen readers read the full text once; the
 * individual letters are hidden from them. The container sets the size
 * through `--cutout-size`.
 */
@Component({
  selector: 'app-cutout-word',
  templateUrl: './cutout-word.html',
  styleUrl: './cutout-word.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.cutout--active]': 'active()' },
})
export class CutoutWord {
  readonly text = input.required<string>();
  /** Varies the cut-out combination between different words. */
  readonly seed = input(0);
  /** Slightly larger letters with a pop, for the selected option. */
  readonly active = input(false);

  /** Letters grouped by word (words never break). */
  protected readonly words = computed(() => {
    const words: CutoutLetter[][] = [[]];
    this.letters().forEach((letter) =>
      letter.char === ' ' ? words.push([]) : words[words.length - 1].push(letter),
    );
    return words.filter((word) => word.length);
  });

  private readonly letters = computed(() => {
    const i = this.seed();
    return [...this.text()].map(
      (char, j): CutoutLetter => ({
        char,
        index: j,
        variant: VARIANTS[(j * 3 + i * 2) % VARIANTS.length],
        tilt: `${TILTS[(j * 7 + i * 3) % TILTS.length]}deg`,
        scale: SCALES[(j * 5 + i) % SCALES.length],
        alt: (j * 3 + i) % 4 === 1,
      }),
    );
  });
}
