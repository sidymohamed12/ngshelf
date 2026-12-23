import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChampPhrase, FormulairePhraseComponent } from '../formulaire-phrase.component';

/** IntersectionObserver commandé par le test : `entrer` fait entrer tous les éléments observés dans l'écran. */
let entrer: () => void;
const deconnecter = vi.fn();
class ObservateurFactice {
  readonly #cibles = new Set<Element>();
  constructor(rappel: IntersectionObserverCallback) {
    entrer = () =>
      rappel(
        [...this.#cibles].map(
          (target) => ({ target, isIntersecting: true }) as unknown as IntersectionObserverEntry,
        ),
        this as unknown as IntersectionObserver,
      );
  }
  readonly observe = (cible: Element): void => void this.#cibles.add(cible);
  readonly unobserve = (cible: Element): void => void this.#cibles.delete(cible);
  readonly disconnect = deconnecter;
}

const PHRASE: readonly (string | ChampPhrase)[] = [
  'Je suis',
  { nom: 'prenom', libelle: 'votre prénom', exemple: 'Awa' },
  ', je veux',
  { nom: 'besoin', libelle: 'votre besoin', exemple: 'un site', options: ['un site', 'un logo'] },
  '. Écrivez à',
  { nom: 'email', libelle: 'votre e-mail', exemple: 'awa@exemple.sn', type: 'email' },
  { nom: 'note', libelle: 'une note', exemple: 'rien', facultatif: true },
];
const COMPLET = { prenom: 'Khady', besoin: 'un logo', email: 'khady@exemple.sn' };

describe('FormulairePhraseComponent', () => {
  let fixture: ComponentFixture<FormulairePhraseComponent>;
  let racine: HTMLElement;

  beforeEach(() => {
    // Images d'animation jouées sur une horloge du test : le résultat ne dépend pas de la machine.
    let horloge = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) =>
      window.setTimeout(() => rappel((horloge += 16)), 0),
    );
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));
    deconnecter.mockClear();
    vi.stubGlobal('IntersectionObserver', ObservateurFactice);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FormulairePhraseComponent);
    const toutes = { titre: 'Contact', phrase: PHRASE, ...entrees };
    for (const [nom, valeur] of Object.entries(toutes)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(racine.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  const soumettre = async (): Promise<void> => {
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  };

  it('écrit la phrase, ponctuation collée au champ qui la précède', async () => {
    await monter();
    const mots = [...racine.querySelectorAll('[data-mot]')].map((m) =>
      m.querySelector(':scope > span:last-child')?.textContent?.trim(),
    );
    expect(mots.slice(0, 7)).toEqual(['Je', 'suis', ',', 'je', 'veux', '.', 'Écrivez']);
  });

  it('nomme chaque champ', async () => {
    await monter();
    const noms = [...racine.querySelectorAll('input, select')].map((c) =>
      c.getAttribute('aria-label'),
    );
    expect(noms).toEqual(['votre prénom', 'votre besoin', 'votre e-mail', 'une note']);
  });

  it('dit ce qui manque et n’envoie rien ; un champ facultatif ne bloque pas', async () => {
    await monter({ valeurs: { prenom: 'Khady', email: 'khady@exemple' } });
    const emis = vi.fn();
    fixture.componentInstance.envoi.subscribe(emis);
    await soumettre();
    expect(emis).not.toHaveBeenCalled();
    expect(racine.querySelector('[role="alert"]')?.textContent).toBe(
      'Il reste à compléter : votre besoin, votre e-mail.',
    );
    fixture.componentRef.setInput('valeurs', COMPLET);
    await fixture.whenStable();
    expect(racine.querySelector('[role="alert"]')?.textContent).toBe('');
    await soumettre();
    expect(emis).toHaveBeenCalledExactlyOnceWith(COMPLET);
    expect(fixture.componentInstance.etat()).toBe('envoi');
  });

  it('range la saisie sous le nom du champ', async () => {
    await monter();
    const champ = racine.querySelector('input');
    if (champ) champ.value = 'Awa';
    champ?.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.valeurs()).toEqual({ prenom: 'Awa' });
  });

  it('remplace la phrase par la réponse, puis repart à vide', async () => {
    await monter({ valeurs: COMPLET, merci: 'Reçu.' });
    fixture.componentRef.setInput('etat', 'envoye');
    await vi.waitFor(() => expect(racine.querySelector('[data-recu]')).not.toBeNull());
    fixture.componentRef.setInput('etat', 'repos');
    await vi.waitFor(() => expect(racine.querySelector('[data-recu]')).toBeNull());
    expect(fixture.componentInstance.valeurs()).toEqual({});
  });

  it('garde la saisie quand la requête échoue', async () => {
    await monter({ valeurs: COMPLET, etat: 'erreur' });
    expect(fixture.componentInstance.valeurs()).toEqual(COMPLET);
    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('réessayez');
  });

  it('pose les mots à l’entrée dans l’écran, sauf animations coupées', async () => {
    await monter();
    expect(racine.querySelector('[data-attend]')).not.toBeNull();
    await new Promise((resoudre) => requestAnimationFrame(resoudre));
    entrer();
    await fixture.whenStable();
    expect(racine.querySelector('[data-attend]')).toBeNull();
    fixture.destroy();
    await monter({ animations: false });
    expect(racine.querySelector('[data-attend]')).toBeNull();
  });
});
