import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NewsletterAvionComponent } from '../newsletter-avion.component';

describe('NewsletterAvionComponent', () => {
  let fixture: ComponentFixture<NewsletterAvionComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    document.body.replaceChildren();
    fixture = TestBed.createComponent(NewsletterAvionComponent);
    const toutes = { titre: 'La lettre', ...entrees };
    for (const [nom, valeur] of Object.entries(toutes)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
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

  const phase = (): string | null | undefined =>
    racine.querySelector('section')?.getAttribute('data-phase');
  async function envoyer(adresse: string): Promise<void> {
    const champ = racine.querySelector('input');
    if (champ) champ.value = adresse;
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('refuse une adresse incomplète et le dit', async () => {
    await monter();
    const recues: string[] = [];
    fixture.componentInstance.inscription.subscribe((a) => recues.push(a));
    await envoyer('awa@exemple');
    expect(recues).toEqual([]);
    expect(racine.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('adresse complète');
    expect(phase()).toBe('lettre');
  });

  it('émet l’adresse, attend la réponse, puis remercie', async () => {
    await monter();
    const recues: string[] = [];
    fixture.componentInstance.inscription.subscribe((a) => recues.push(a));
    await envoyer(' awa@exemple.sn ');
    expect(recues).toEqual(['awa@exemple.sn']);
    expect(fixture.componentInstance.etat()).toBe('envoi');
    expect(phase()).toBe('avion');
    expect(racine.querySelector('form')?.hasAttribute('inert')).toBe(true);
    fixture.componentRef.setInput('etat', 'envoye');
    await vi.waitFor(() => expect(phase()).toBe('parti'));
    const merci = racine.querySelector<HTMLElement>('[tabindex="-1"]');
    await vi.waitFor(() => expect(document.activeElement).toBe(merci));
  });

  it('n’envoie pas deux fois pendant la requête', async () => {
    await monter();
    const emis = vi.fn();
    fixture.componentInstance.inscription.subscribe(emis);
    await envoyer('awa@exemple.sn');
    await envoyer('awa@exemple.sn');
    expect(emis).toHaveBeenCalledTimes(1);
  });

  it('rend la lettre remplie quand la requête échoue', async () => {
    await monter();
    await envoyer('awa@exemple.sn');
    fixture.componentRef.setInput('etat', 'erreur');
    await vi.waitFor(() => expect(phase()).toBe('lettre'));
    await fixture.whenStable();
    expect(racine.querySelector('input')?.value).toBe('awa@exemple.sn');
    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('réessayez');
  });
});
