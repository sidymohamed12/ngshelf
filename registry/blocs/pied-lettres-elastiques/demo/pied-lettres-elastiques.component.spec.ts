import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ColonnePied, PiedLettresElastiquesComponent } from '../pied-lettres-elastiques.component';

const COLONNES: readonly ColonnePied[] = [
  { titre: 'Maison', liens: [{ libelle: 'Fours', route: '/fours' }] },
  { titre: 'Légal', liens: [{ libelle: 'Mentions', route: '/mentions' }] },
];

describe('PiedLettresElastiquesComponent', () => {
  let fixture: ComponentFixture<PiedLettresElastiquesComponent>;
  let racine: HTMLElement;

  const nom = (): HTMLElement | null => racine.querySelector('footer > [aria-hidden="true"]');
  const etirements = (): number[] =>
    [...(nom()?.firstElementChild?.children ?? [])].map((lettre) =>
      Number((lettre as HTMLElement).style.getPropertyValue('--e')),
    );
  const attendre = (ms: number): Promise<void> =>
    new Promise((resoudre) => setTimeout(resoudre, ms));

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(PiedLettresElastiquesComponent);
    fixture.componentRef.setInput('marque', 'Levain');
    fixture.componentRef.setInput('colonnes', COLONNES);
    for (const [cle, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(cle, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('découpe le nom en lettres décoratives et le donne entier aux lecteurs d’écran', async () => {
    await monter();
    expect(nom()?.firstElementChild?.children.length).toBe(6);
    expect(racine.querySelector('footer > p')?.textContent).toBe('Levain');
  });

  it('rend les colonnes de liens dans une navigation nommée', async () => {
    await monter();
    expect(racine.querySelector('nav')?.getAttribute('aria-label')).toBe('Pied de page');
    const liens = [...racine.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/fours', '/mentions']);
  });

  it('n’affiche ni navigation, ni accroche, ni mentions quand elles sont vides', async () => {
    await monter({ colonnes: [] });
    expect(racine.querySelector('nav')).toBeNull();
    expect(racine.querySelectorAll('footer p').length).toBe(1);
  });

  it('étire les lettres au clic', async () => {
    await monter();
    nom()?.click();
    await vi.waitFor(() => expect(Math.max(...etirements())).toBeGreaterThan(0.05), {
      timeout: 2000,
      interval: 20,
    });
  });

  it('laisse les lettres immobiles quand les animations sont coupées', async () => {
    await monter({ animations: false });
    nom()?.click();
    await attendre(150);
    expect(Math.max(...etirements())).toBe(0);
  });
});
