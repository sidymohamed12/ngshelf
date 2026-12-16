import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarteRevelee, TexteReveleCartesComponent } from '../texte-revele-cartes.component';

const CARTES: readonly CarteRevelee[] = [
  { image: 'a.svg', etiquette: 'Bois', titre: 'Essences', texte: 'Du chêne local.' },
  { image: 'b.svg', titre: 'Pièces uniques' },
  { image: 'c.svg', alt: 'Un établi', titre: 'Finition' },
];

describe('TexteReveleCartesComponent', () => {
  let fixture: ComponentFixture<TexteReveleCartesComponent>;
  let racine: HTMLElement;

  const section = (): HTMLElement | null => racine.querySelector('section');
  const progression = (): number => Number(section()?.style.getPropertyValue('--ngs-p'));

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TexteReveleCartesComponent);
    fixture.componentRef.setInput('titre', 'Une table faite pour durer');
    fixture.componentRef.setInput('cartes', CARTES);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(titre?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Une table faite pour durer');
    expect(section()?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  it('découpe le texte en mots numérotés et donne leur nombre', async () => {
    await monter();
    const mots = [...racine.querySelectorAll('h2 span')];
    expect(mots.map((m) => m.textContent)).toEqual(['Une', 'table', 'faite', 'pour', 'durer']);
    expect(mots.map((m) => (m as HTMLElement).style.getPropertyValue('--i'))).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
    ]);
    expect(section()?.style.getPropertyValue('--n')).toBe('5');
  });

  it('numérote les cartes 01, 02… et ne cache que le numéro aux lecteurs d’écran', async () => {
    await monter();
    const numeros = [...racine.querySelectorAll('li [aria-hidden="true"]')];
    expect(numeros.map((n) => n.textContent)).toEqual(['01', '02', '03']);
    expect(racine.querySelectorAll('h3').length).toBe(3);
  });

  it('n’affiche étiquette, texte et surtitre que s’ils existent', async () => {
    await monter();
    expect(racine.querySelectorAll('li p').length).toBe(1);
    expect(racine.textContent).toContain('Bois');
    expect(racine.querySelector('section > div > div > p')).toBeNull();
    fixture.componentRef.setInput('surtitre', 'L’atelier');
    await fixture.whenStable();
    expect(racine.textContent).toContain('L’atelier');
  });

  it('laisse les images décoratives sauf texte alternatif donné', async () => {
    await monter();
    const alts = [...racine.querySelectorAll('img')].map((i) => i.getAttribute('alt'));
    expect(alts).toEqual(['', '', 'Un établi']);
  });

  it('pose le thème et la taille du texte en attribut et variable CSS', async () => {
    await monter({ fond: 'clair', tailleTexte: 80, longueur: 7 });
    expect(section()?.getAttribute('data-fond')).toBe('clair');
    expect(section()?.style.getPropertyValue('--ngs-taille')).toBe('0.8');
    expect(section()?.style.getPropertyValue('--ngs-longueur')).toBe('7');
  });

  it('pose la progression en pilotage manuel, bornée entre 0 et 1', async () => {
    await monter({ pilotage: 'manuel', progression: 0.25 });
    expect(progression()).toBe(0.25);
    fixture.componentRef.setInput('progression', 9);
    await fixture.whenStable();
    expect(progression()).toBe(1);
  });

  it('mesure la distance de glissement des cartes sans erreur', async () => {
    await monter();
    expect(section()?.style.getPropertyValue('--parcours')).toMatch(/^\d+(\.\d+)?px$/);
  });

  it('suit le défilement de la fenêtre et de sa taille, puis retire ses écouteurs à la destruction', async () => {
    const retrait = vi.spyOn(window, 'removeEventListener');
    await monter();
    fixture.destroy();
    expect(retrait).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(retrait).toHaveBeenCalledWith('resize', expect.any(Function));
    retrait.mockRestore();
  });

  it('coupe le mouvement avec animations = false (classe sur l’hôte)', async () => {
    await monter({ animations: false });
    expect(racine.classList.contains('ngs-sans-animation')).toBe(true);
  });
});
