import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogoTitreGeant, TitreGeantLogosComponent } from '../titre-geant-logos.component';

const LOGOS: readonly LogoTitreGeant[] = [
  { src: 'a.svg', alt: 'Atlas' },
  { src: 'b.svg', alt: 'Boréa' },
  { src: 'c.svg', alt: 'Cap' },
  { src: 'd.svg', alt: 'Delta' },
];

describe('TitreGeantLogosComponent', () => {
  let fixture: ComponentFixture<TitreGeantLogosComponent>;
  let racine: HTMLElement;

  const section = (): HTMLElement | null => racine.querySelector('section');
  const progression = (): number => Number(section()?.style.getPropertyValue('--ngs-p'));
  const rangees = (): NodeListOf<Element> => racine.querySelectorAll('[data-sens]');

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TitreGeantLogosComponent);
    fixture.componentRef.setInput('titre', 'Ils nous font\nconfiance');
    fixture.componentRef.setInput('logos', LOGOS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(titre?.id).toBeTruthy();
    expect(section()?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  it('découpe le titre en lignes et met seule la dernière en couleur d’action', async () => {
    await monter();
    const lignes = [...racine.querySelectorAll('h2 span')];
    expect(lignes.map((l) => l.textContent?.trim())).toEqual(['Ils nous font', 'confiance']);
    expect(lignes.map((l) => l.getAttribute('data-accent'))).toEqual(['false', 'true']);
  });

  it('met la dernière ligne en orange par défaut, réglable, ou en couleur d’action si vide', async () => {
    await monter();
    expect(section()?.style.getPropertyValue('--ngs-accent')).toBe('#f97316');
    fixture.componentRef.setInput('couleurAccent', '#6d28d9');
    await fixture.whenStable();
    expect(section()?.style.getPropertyValue('--ngs-accent')).toBe('#6d28d9');
    fixture.componentRef.setInput('couleurAccent', '');
    await fixture.whenStable();
    expect(section()?.style.getPropertyValue('--ngs-accent')).toBe('');
  });

  it('ne met aucune ligne en couleur quand le titre n’en a qu’une', async () => {
    await monter({ titre: 'Partenaires' });
    expect(racine.querySelector('h2 span')?.getAttribute('data-accent')).toBe('false');
  });

  it('répartit les logos à tour de rôle sur deux rangées de sens opposés', async () => {
    await monter();
    expect(rangees().length).toBe(2);
    expect([...rangees()].map((r) => r.getAttribute('data-sens'))).toEqual(['avant', 'arriere']);
    const noms = (r: Element | undefined): string[] =>
      [...(r?.querySelectorAll('img[alt]:not([alt=""])') ?? [])].map(
        (i) => i.getAttribute('alt') ?? '',
      );
    expect(noms(rangees()[0])).toEqual(['Atlas', 'Cap']);
    expect(noms(rangees()[1])).toEqual(['Boréa', 'Delta']);
  });

  it('borne le nombre de rangées entre 1 et 3', async () => {
    await monter({ rangs: 9 });
    expect(rangees().length).toBe(3);
    fixture.componentRef.setInput('rangs', 0);
    await fixture.whenStable();
    expect(rangees().length).toBe(1);
  });

  it('répète chaque rangée trois fois et cache les copies aux lecteurs d’écran', async () => {
    await monter({ rangs: 1 });
    const elements = racine.querySelectorAll('li');
    expect(elements.length).toBe(LOGOS.length * 3);
    expect(racine.querySelectorAll('li[aria-hidden="true"]').length).toBe(LOGOS.length * 2);
    expect(racine.querySelectorAll('img[alt=""]').length).toBe(LOGOS.length * 2);
  });

  it('n’affiche la légende que si elle a un texte', async () => {
    await monter();
    expect(racine.querySelector('p')).toBeNull();
    fixture.componentRef.setInput('legende', 'Cent partenaires');
    await fixture.whenStable();
    expect(racine.querySelector('p')?.textContent?.trim()).toBe('Cent partenaires');
  });

  it('transmet longueur, amplitude, réduction et taille du titre en variables CSS', async () => {
    await monter({ longueur: 4, amplitude: 30, reduction: 50, tailleTitre: 80 });
    const style = section()?.style;
    expect(style?.getPropertyValue('--ngs-longueur')).toBe('4');
    expect(style?.getPropertyValue('--ngs-amplitude')).toBe('30');
    expect(style?.getPropertyValue('--ngs-reduction')).toBe('0.5');
    expect(style?.getPropertyValue('--ngs-taille')).toBe('0.8');
  });

  it('pose la progression en pilotage manuel, bornée entre 0 et 1', async () => {
    await monter({ pilotage: 'manuel', progression: 0.25 });
    expect(progression()).toBe(0.25);
    fixture.componentRef.setInput('progression', 9);
    await fixture.whenStable();
    expect(progression()).toBe(1);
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
