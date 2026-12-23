import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TraineeImagesComponent } from '../trainee-images.component';

const IMAGES = ['a.svg', 'b.svg', 'c.svg'];

describe('TraineeImagesComponent', () => {
  let fixture: ComponentFixture<TraineeImagesComponent>;
  let racine: HTMLElement;
  let animer: ReturnType<typeof vi.fn>;
  const origine = HTMLElement.prototype.animate;

  beforeEach(() => {
    animer = vi.fn();
    HTMLElement.prototype.animate = animer as unknown as typeof origine;
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    HTMLElement.prototype.animate = origine;
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TraineeImagesComponent);
    fixture.componentRef.setInput('titre', 'Montrez-nous');
    fixture.componentRef.setInput('images', IMAGES);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function glisser(): Promise<void> {
    const section = racine.querySelector('section');
    for (const x of [0, 600]) {
      section?.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: 40 }));
    }
    await new Promise((resoudre) => setTimeout(resoudre, 200));
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(racine.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  it('garde les images décoratives', async () => {
    await monter();
    const images = [...racine.querySelectorAll('img')];
    expect(images.map((i) => i.getAttribute('alt'))).toEqual(['', '', '']);
    expect(images[0]?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('n’affiche les actions que si elles existent', async () => {
    await monter();
    expect(racine.querySelector('a')).toBeNull();
    fixture.componentRef.setInput('action', 'Envoyer');
    fixture.componentRef.setInput('routeAction', '/envoi');
    await fixture.whenStable();
    expect(racine.querySelector('a')?.getAttribute('href')).toBe('/envoi');
  });

  it('sème des images quand le pointeur a parcouru la distance', async () => {
    await monter({ distance: 50 });
    await glisser();
    expect(animer).toHaveBeenCalled();
  });

  it('ne sème rien quand les animations sont coupées', async () => {
    await monter({ distance: 50, animations: false });
    await glisser();
    expect(animer).not.toHaveBeenCalled();
  });
});
