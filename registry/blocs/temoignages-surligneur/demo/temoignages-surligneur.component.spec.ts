import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TemoignagesSurligneurComponent } from '../temoignages-surligneur.component';

const COMMUN = { role: 'Client', portrait: 'p.jpg' };
const TEMOIGNAGES = [
  { ...COMMUN, citation: 'On dort mieux. Vraiment mieux !', surligne: 'dort mieux', nom: 'Awa' },
  { ...COMMUN, citation: 'Rien à redire.', surligne: 'absent', nom: 'Cheikh' },
];

describe('TemoignagesSurligneurComponent', () => {
  let fixture: ComponentFixture<TemoignagesSurligneurComponent>;
  let racine: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TemoignagesSurligneurComponent);
    fixture.componentRef.setInput('titre', 'Avis');
    fixture.componentRef.setInput('temoignages', TEMOIGNAGES);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });
  const phrases = (): HTMLElement[] => [...racine.querySelectorAll('blockquote')];

  it('garde le texte exact de la citation, espaces et ponctuation compris', () => {
    expect(phrases().map((phrase) => phrase.textContent?.trim())).toEqual(
      TEMOIGNAGES.map((temoignage) => temoignage.citation),
    );
  });

  it('ne surligne que le passage demandé, et rien s’il n’est pas dans la citation', () => {
    expect(phrases()[0]?.querySelector('mark')?.textContent).toBe('dort mieux');
    expect(phrases()[1]?.querySelector('mark')).toBeNull();
  });

  it('passe le feutre mot après mot, une fois la phrase posée', () => {
    const delai = (mot: Element, nom: string): number =>
      Number.parseFloat((mot as HTMLElement).style.getPropertyValue(nom));
    const mots = [...(phrases()[0]?.querySelectorAll('span') ?? [])];
    const encres = [...(phrases()[0]?.querySelectorAll('mark span') ?? [])].map((mot) =>
      delai(mot, '--encre'),
    );
    expect(encres[0]).toBeGreaterThan(delai(mots.at(-1) as Element, '--delai'));
    expect(encres[1]).toBeGreaterThan(encres[0] ?? 0);
  });

  it('change de témoignage par les portraits', async () => {
    const boutons = racine.querySelectorAll('button');
    boutons[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(1);
    expect(boutons[1]?.getAttribute('aria-pressed')).toBe('true');
    expect(racine.querySelector('figure[data-actif]')?.textContent).toContain('Cheikh');
  });
});
