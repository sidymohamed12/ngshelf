import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConnexionVoletsComponent } from '../connexion-volets.component';

describe('ConnexionVoletsComponent', () => {
  let fixture: ComponentFixture<ConnexionVoletsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ConnexionVoletsComponent);
    for (const [nom, valeur] of Object.entries({ marque: 'Rivage', image: 'a.jpg', ...entrees })) {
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

  const visible = (): HTMLFormElement =>
    racine.querySelector('form:not([inert])') as HTMLFormElement;
  async function envoyer(valeurs: Readonly<Record<string, string>>): Promise<void> {
    for (const [nom, valeur] of Object.entries(valeurs)) {
      (visible().querySelector(`[name="${nom}"]`) as HTMLInputElement).value = valeur;
    }
    visible().dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('vérifie les champs avant de les donner', async () => {
    await monter();
    const connexion = vi.fn();
    fixture.componentInstance.connexion.subscribe(connexion);
    await envoyer({ email: 'awa@', motDePasse: 'x' });
    expect(connexion).not.toHaveBeenCalled();
    expect(visible().querySelector('[aria-invalid]')).toBe(document.activeElement);
    await envoyer({ email: 'awa@exemple.sn', motDePasse: 'x' });
    expect(connexion).toHaveBeenCalledWith({ nom: '', email: 'awa@exemple.sn', motDePasse: 'x' });
  });

  it('passe à l’inscription, qui demande un mot de passe assez long', async () => {
    await monter();
    const inscription = vi.fn();
    fixture.componentInstance.inscription.subscribe(inscription);
    visible().querySelector<HTMLElement>('p button')?.click();
    await fixture.whenStable();
    expect(visible().querySelector('[name="nom"]')).toBe(document.activeElement);
    await envoyer({ nom: 'Awa', email: 'awa@exemple.sn', motDePasse: 'court' });
    expect(visible().textContent).toContain('au moins 8');
    await envoyer({ motDePasse: 'assez long' });
    expect(inscription).toHaveBeenCalledTimes(1);
  });
});
