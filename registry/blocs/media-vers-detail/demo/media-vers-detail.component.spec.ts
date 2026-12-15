import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MediaVersDetailComponent } from '../media-vers-detail.component';

describe('MediaVersDetailComponent', () => {
  let fixture: ComponentFixture<MediaVersDetailComponent>;
  let racine: HTMLElement;

  const section = (): HTMLElement | null => racine.querySelector('section');
  const progression = (): number => Number(section()?.style.getPropertyValue('--ngs-p'));

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(MediaVersDetailComponent);
    fixture.componentRef.setInput('src', 'images/a.svg');
    fixture.componentRef.setInput('titre', 'Un titre');
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(titre?.textContent?.trim()).toBe('Un titre');
    expect(section()?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('Un titre');
  });

  it('affiche le titre plein écran en doublon caché aux lecteurs d’écran', async () => {
    await monter();
    const doublon = racine.querySelector('[aria-hidden="true"]');
    expect(doublon?.textContent).toContain('Un titre');
    expect(racine.querySelectorAll('h1, h2, h3').length).toBe(1);
  });

  it('laisse l’image décorative par défaut et reprend le texte alternatif demandé', async () => {
    await monter();
    expect(racine.querySelector('img')?.getAttribute('alt')).toBe('');
    fixture.componentRef.setInput('alt', 'Un cockpit');
    await fixture.whenStable();
    expect(racine.querySelector('img')?.getAttribute('alt')).toBe('Un cockpit');
  });

  it('n’affiche que les éléments de la fiche qui ont un contenu', async () => {
    await monter();
    expect(racine.querySelector('a')).toBeNull();
    expect(racine.querySelector('ul')).toBeNull();
    fixture.componentRef.setInput('sousTitre', 'Un sous-titre');
    fixture.componentRef.setInput('infos', ['7 modules', '6 h']);
    fixture.componentRef.setInput('points', ['Un', 'Deux', 'Trois']);
    fixture.componentRef.setInput('texte', 'Un paragraphe');
    fixture.componentRef.setInput('action', 'Accéder');
    fixture.componentRef.setInput('lienAction', '/formation');
    fixture.componentRef.setInput('mention', 'Une mention');
    await fixture.whenStable();
    expect(racine.textContent).toContain('Un sous-titre');
    expect(racine.querySelectorAll('li').length).toBe(5);
    expect(racine.querySelector('a')?.getAttribute('href')).toBe('/formation');
    expect(racine.textContent).toContain('Une mention');
  });

  it('pose la progression en pilotage manuel, bornée, et marque la fin pour cacher la fiche avant', async () => {
    await monter({ pilotage: 'manuel', progression: 0.25 });
    expect(progression()).toBe(0.25);
    expect(section()?.dataset['fin']).toBe('non');
    fixture.componentRef.setInput('progression', 9);
    await fixture.whenStable();
    expect(progression()).toBe(1);
    expect(section()?.dataset['fin']).toBe('oui');
  });

  it('démarre à zéro en pilotage par le défilement', async () => {
    await monter();
    expect(progression()).toBe(0);
  });

  it('transmet côté, longueur, tailles de départ, zoom et voile', async () => {
    await monter({
      cote: 'droite',
      longueur: 6,
      largeurDepart: 50,
      hauteurDepart: 70,
      zoomDepart: 2,
      voile: 30,
    });
    const style = section()?.style;
    expect(section()?.getAttribute('data-cote')).toBe('droite');
    expect(style?.getPropertyValue('--ngs-longueur')).toBe('6');
    expect(style?.getPropertyValue('--ngs-largeur')).toBe('50');
    expect(style?.getPropertyValue('--ngs-hauteur')).toBe('70');
    expect(style?.getPropertyValue('--ngs-zoom')).toBe('2');
    expect(style?.getPropertyValue('--ngs-voile')).toBe('30');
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
