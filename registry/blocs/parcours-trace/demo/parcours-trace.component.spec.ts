import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ParcoursTraceComponent } from '../parcours-trace.component';

const ETAPES = ['Trier', 'Torréfier', 'Goûter'].map((titre) => ({
  titre,
  texte: 'Texte ' + titre,
}));

describe('ParcoursTraceComponent', () => {
  let fixture: ComponentFixture<ParcoursTraceComponent>;
  let racine: HTMLElement;

  beforeEach(() => {
    // Trois bornes à 100, 500 et 900 px sous le haut de la piste, décalées de part et d'autre.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (!('borne' in this.dataset)) return new DOMRect(0, 0, 1000, 1000);
      const rang = [...racine.querySelectorAll('[data-borne]')].indexOf(this);
      return new DOMRect(rang % 2 ? 580 : 380, 80 + rang * 400, 40, 40);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ParcoursTraceComponent);
    racine = fixture.nativeElement as HTMLElement;
    for (const [nom, valeur] of Object.entries({ titre: 'Méthode', etapes: ETAPES, ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    await fixture.whenStable();
  }
  const atteintes = (): number => racine.querySelectorAll('li[data-atteinte]').length;
  const tete = (): number[] =>
    /translate\(([\d.-]+)px, ([\d.-]+)px\)/
      .exec(racine.querySelector<HTMLElement>('svg + span')?.style.transform ?? '')
      ?.slice(1)
      .map(Number) ?? [];

  it('fait passer le tracé par le centre de chaque borne', async () => {
    await monter({ pilotage: 'manuel' });
    const d = racine.querySelector('path')?.getAttribute('d') ?? '';
    for (const point of ['400.0 100.0', '600.0 500.0', '400.0 900.0']) expect(d).toContain(point);
  });

  it('ouvre les étapes à mesure que la tête les atteint', async () => {
    await monter({ pilotage: 'manuel', progression: 0 });
    expect(atteintes()).toBe(0);
    fixture.componentRef.setInput('progression', 0.6);
    await fixture.whenStable();
    expect(atteintes()).toBe(2);
    fixture.componentRef.setInput('progression', 1);
    await fixture.whenStable();
    expect(atteintes()).toBe(3);
    expect(tete()).toEqual([400, 900]);
  });

  it('montre tout quand les animations sont coupées', async () => {
    await monter({ animations: false, pilotage: 'manuel', progression: 0 });
    expect(atteintes()).toBe(3);
  });
});
