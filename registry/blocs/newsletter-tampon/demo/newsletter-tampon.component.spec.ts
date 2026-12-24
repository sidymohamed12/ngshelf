import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NewsletterTamponComponent } from '../newsletter-tampon.component';

describe('NewsletterTamponComponent', () => {
  let fixture: ComponentFixture<NewsletterTamponComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NewsletterTamponComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Carte',
      image: 'a.jpg',
      merci: 'À dimanche',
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

  const etat = (): string | undefined =>
    racine.querySelector<HTMLElement>('section')?.dataset['etat'];
  async function envoyer(adresse: string): Promise<void> {
    (racine.querySelector('input') as HTMLInputElement).value = adresse;
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('refuse une adresse vide ou fausse', async () => {
    await monter();
    const inscrire = vi.fn();
    fixture.componentInstance.inscrire.subscribe(inscrire);
    await envoyer('awa');
    expect(racine.querySelector('[role="alert"]')).not.toBeNull();
    expect(inscrire).not.toHaveBeenCalled();
    expect(etat()).toBe('ecrire');
  });

  it('tamponne, retourne la carte, puis recommence', async () => {
    await monter();
    const inscrire = vi.fn();
    fixture.componentInstance.inscrire.subscribe(inscrire);
    await envoyer('awa@exemple.sn');
    expect(inscrire).toHaveBeenCalledWith('awa@exemple.sn');
    expect(etat()).toBe('cachet');
    await vi.waitFor(() => expect(etat()).toBe('dos'), 4000);
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(etat()).toBe('ecrire');
    expect(racine.querySelector('input')?.value).toBe('');
  });
});
