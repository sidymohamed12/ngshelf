import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormulaireConversationComponent } from '../formulaire-conversation.component';

describe('FormulaireConversationComponent', () => {
  let fixture: ComponentFixture<FormulaireConversationComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FormulaireConversationComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Devis',
      questions: [
        { cle: 'nom', question: 'Votre nom ?' },
        { cle: 'mail', question: 'Où répondre ?', genre: 'email' },
        { cle: 'note', question: 'Une note ?', facultative: true },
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

  const ici = (): HTMLElement => racine.querySelector('[data-ici]') as HTMLElement;
  const erreur = (): string => ici().querySelector('[role="alert"]')?.textContent?.trim() ?? '';
  async function valider(reponse?: string): Promise<void> {
    const champ = ici().querySelector('input');
    if (champ && reponse !== undefined) {
      champ.value = reponse;
      champ.dispatchEvent(new Event('input'));
    }
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('retient la question tant que la réponse manque ou n’est pas valable', async () => {
    await monter();
    await valider();
    expect(erreur()).toContain('Écrivez une réponse');
    expect(ici().textContent).toContain('Votre nom ?');
    await valider('Awa');
    expect(ici().textContent).toContain('Où répondre ?');
    expect(document.activeElement).toBe(ici().querySelector('input'));
    await valider('awa@exemple');
    expect(erreur()).toContain('incomplète');
    expect(ici().querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('récapitule, laisse corriger, puis envoie les réponses une seule fois', async () => {
    await monter();
    const envois: unknown[] = [];
    fixture.componentInstance.envoye.subscribe((reponses) => envois.push(reponses));
    await valider('Awa');
    await valider('awa@exemple.sn');
    await valider();
    expect(ici().textContent).toContain('Sans réponse');
    expect(envois).toHaveLength(0);
    ici().querySelector('button')?.click();
    await fixture.whenStable();
    expect(ici().querySelector('input')?.value).toBe('Awa');
    await valider('Awa N.');
    await valider();
    await valider();
    await valider();
    await valider();
    expect(envois).toEqual([{ nom: 'Awa N.', mail: 'awa@exemple.sn' }]);
    expect(ici().textContent).toContain('merci');
  });

  it('rend inertes les questions cachées', async () => {
    await monter();
    const inertes = [...racine.querySelectorAll('form > div[data-cote]')];
    expect(inertes).toHaveLength(4);
    expect(inertes.every((etape) => etape.hasAttribute('inert'))).toBe(true);
  });
});
