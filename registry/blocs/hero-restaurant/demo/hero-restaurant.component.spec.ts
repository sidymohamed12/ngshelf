import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeroRestaurantComponent } from '../hero-restaurant.component';

describe('HeroRestaurantComponent', () => {
  let fixture: ComponentFixture<HeroRestaurantComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(HeroRestaurantComponent);
    fixture.componentRef.setInput('titre', 'Le yassa du vendredi');
    fixture.componentRef.setInput('texte', 'Cuisine de saison.');
    fixture.componentRef.setInput('image', 'images/a.webp');
    fixture.componentRef.setInput('alt', 'Un plat');
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(titre?.textContent?.trim()).toBe('Le yassa du vendredi');
    expect(racine.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  it('n’affiche surtitre, pastille, chiffres clés et boutons que s’ils sont renseignés', async () => {
    await monter();
    expect(racine.querySelector('dl')).toBeNull();
    expect(racine.querySelectorAll('a')).toHaveLength(0);
    expect(racine.textContent).not.toContain('Ouvert');
    fixture.componentRef.setInput('surtitre', 'Dakar');
    fixture.componentRef.setInput('badge', 'Ouvert ce soir');
    fixture.componentRef.setInput('faits', [{ valeur: '4,8', libelle: 'note' }]);
    fixture.componentRef.setInput('action', 'Réserver');
    fixture.componentRef.setInput('routeAction', '/reserver');
    await fixture.whenStable();
    expect(racine.textContent).toContain('Dakar');
    expect(racine.textContent).toContain('Ouvert ce soir');
    expect(racine.querySelector('dd')?.textContent?.trim()).toBe('4,8');
    expect(racine.querySelector('a')?.getAttribute('href')).toBe('/reserver');
  });

  it('place la photo du côté demandé et règle la taille du titre', async () => {
    await monter({ disposition: 'image-gauche', tailleTitre: 120 });
    const section = racine.querySelector<HTMLElement>('section');
    expect(section?.getAttribute('data-disposition')).toBe('image-gauche');
    expect(section?.style.getPropertyValue('--ngs-k-titre')).toBe('1.2');
  });
});
