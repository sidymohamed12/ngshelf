import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FaqFiltreComponent } from '../faq-filtre.component';

describe('FaqFiltreComponent', () => {
  let fixture: ComponentFixture<FaqFiltreComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FaqFiltreComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Questions',
      questions: [
        { question: 'Où dormir l’été ?', reponse: 'Dehors.' },
        { question: 'Et le feu ?', reponse: 'Avec du bois.' },
        { question: 'Payer ?', reponse: 'Sur place.' },
      ],
      ...entrees,
    })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }
  afterEach(() => {
    racine.remove();
    vi.restoreAllMocks();
  });

  async function chercher(texte: string): Promise<void> {
    const champ = racine.querySelector('input') as HTMLInputElement;
    champ.value = texte;
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('filtre sans tenir compte des accents et ouvre la seule trouvée', async () => {
    await monter();
    await chercher('ETE');
    expect(racine.querySelectorAll('[data-gardee]')).toHaveLength(1);
    expect(racine.querySelector('[data-ouverte]')?.textContent).toContain('Dehors');
    await chercher('');
    expect(racine.querySelectorAll('[data-gardee]')).toHaveLength(3);
    expect(racine.querySelector('[data-ouverte]')).toBeNull();
  });

  it('dit quand rien ne correspond', async () => {
    await monter();
    await chercher('piscine');
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('0 question(s)');
    expect(racine.querySelector('[data-ici]')?.textContent).toContain('piscine');
  });
});
