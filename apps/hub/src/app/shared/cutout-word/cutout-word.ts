import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type LetterVariant = 'paper' | 'ink' | 'red' | 'paper-red';

interface CutoutLetter {
  char: string;
  /** Posición en todo el texto: escalona la animación de salto. */
  index: number;
  variant: LetterVariant;
  tilt: string;
  scale: number;
  alt: boolean;
}

// Tablas fijas en lugar de Math.random(): cada letra tiene siempre el mismo
// recorte, así la palabra no "salta" entre renders ni entre visitas.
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
 * Palabra en letras recortadas. Los lectores de pantalla leen el texto
 * completo una sola vez; las letras sueltas quedan ocultas para ellos.
 * El tamaño lo da `--cutout-size` desde el contenedor.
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
  /** Cambia la combinación de recortes entre palabras distintas. */
  readonly seed = input(0);
  /** Letras algo más grandes y con salto, para la opción seleccionada. */
  readonly active = input(false);

  /** Letras agrupadas por palabra (las palabras no se parten). */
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
