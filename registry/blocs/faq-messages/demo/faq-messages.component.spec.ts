import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FaqMessagesComponent } from '../faq-messages.component';

describe('FaqMessagesComponent', () => {
  let fixture: ComponentFixture<FaqMessagesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FaqMessagesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Questions',
      questions: ['A', 'B', 'C'].map((question) => ({ question, reponse: 'Réponse ' + question })),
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

  const echanges = (): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>('[data-etat]')];

  it('chasse l’échange précédent quand une question est posée', async () => {
    await monter();
    racine.querySelectorAll('button')[2]?.click();
    await fixture.whenStable();
    expect(echanges().map((echange) => echange.dataset['etat'])).toEqual([
      'sorti',
      'attente',
      'ici',
    ]);
    expect(racine.querySelectorAll('button')[2]?.getAttribute('aria-pressed')).toBe('true');
  });

  it('annonce le fil et garde toutes les réponses dans la page', async () => {
    await monter();
    expect(echanges().map((echange) => echange.lastElementChild?.textContent?.trim())).toEqual([
      'Réponse A',
      'Réponse B',
      'Réponse C',
    ]);
    expect(echanges()[0]?.parentElement?.getAttribute('aria-live')).toBe('polite');
  });
});
