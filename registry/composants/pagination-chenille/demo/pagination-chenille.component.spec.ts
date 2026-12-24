import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginationChenilleComponent } from '../pagination-chenille.component';

describe('PaginationChenilleComponent', () => {
  let fixture: ComponentFixture<PaginationChenilleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PaginationChenilleComponent);
    for (const [nom, valeur] of Object.entries({ libelle: 'Photos', total: 4, ...entrees })) {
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

  it('avance, recule en boucle et marque la page', async () => {
    await monter();
    const pastille = (): string | undefined =>
      racine.querySelector<HTMLElement>('[data-sens]')?.dataset['sens'];
    racine.querySelector<HTMLElement>('[aria-label="Page 3"]')?.click();
    await fixture.whenStable();
    expect(racine.querySelector('[aria-current="page"]')?.getAttribute('aria-label')).toBe(
      'Page 3',
    );
    expect(pastille()).toBe('avant');
    racine.querySelector<HTMLElement>('[aria-label="Page 1"]')?.click();
    await fixture.whenStable();
    expect(pastille()).toBe('arriere');
    racine.querySelector<HTMLElement>('[aria-label="Page précédente"]')?.click();
    expect(fixture.componentInstance.actif()).toBe(3);
  });
});
