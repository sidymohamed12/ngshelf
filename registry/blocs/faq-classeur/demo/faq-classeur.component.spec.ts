import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FaqClasseurComponent } from '../faq-classeur.component';

const QUESTIONS = ['A', 'B', 'C'].map((nom) => ({ question: nom, reponse: 'Réponse ' + nom }));

describe('FaqClasseurComponent', () => {
  let fixture: ComponentFixture<FaqClasseurComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FaqClasseurComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'FAQ',
      questions: QUESTIONS,
      ...entrees,
    })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  const onglets = (): HTMLButtonElement[] => [...racine.querySelectorAll('button')];
  const etats = (): (string | null)[] =>
    onglets().map((onglet) => onglet.getAttribute('aria-expanded'));

  it('n’ouvre qu’un dossier à la fois et le referme', async () => {
    await monter();
    expect(etats()).toEqual(['true', 'false', 'false']);
    onglets()[2]?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['false', 'false', 'true']);
    onglets()[2]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(-1);
    expect(etats()).toEqual(['false', 'false', 'false']);
  });

  it('relie chaque onglet à sa réponse', async () => {
    await monter();
    for (const onglet of onglets()) {
      const reponse = racine.querySelector('#' + onglet.getAttribute('aria-controls'));
      expect(reponse?.textContent?.trim()).toBe('Réponse ' + onglet.textContent?.trim());
      expect(reponse?.getAttribute('aria-labelledby')).toBe(onglet.id);
    }
  });

  it('secoue les voisins, sauf quand les animations sont coupées', async () => {
    const animer = vi.fn();
    HTMLElement.prototype.animate = animer;
    try {
      await monter();
      onglets()[1]?.click();
      expect(animer).toHaveBeenCalledTimes(2);
      animer.mockClear();
      await monter({ animations: false });
      onglets()[1]?.click();
      expect(animer).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });
});
