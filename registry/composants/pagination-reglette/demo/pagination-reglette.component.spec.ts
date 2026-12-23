import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginationRegletteComponent } from '../pagination-reglette.component';

describe('PaginationRegletteComponent', () => {
  let fixture: ComponentFixture<PaginationRegletteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PaginationRegletteComponent);
    for (const [nom, valeur] of Object.entries({ total: 40, page: 7, ...entrees })) {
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

  const boutons = (): HTMLButtonElement[] => [
    ...racine.querySelectorAll<HTMLButtonElement>('button[aria-label]'),
  ];

  it('avance d’une page, annonce la page et s’arrête aux deux bouts', async () => {
    await monter({ page: 39 });
    boutons()[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.page()).toBe(40);
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('Page 40 sur 40');
    expect(boutons().map((bouton) => bouton.disabled)).toEqual([false, true]);
    fixture.componentRef.setInput('page', -3);
    await fixture.whenStable();
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('Page 1 sur 40');
    expect(boutons().map((bouton) => bouton.disabled)).toEqual([true, false]);
  });

  it('saute à la graduation cliquée', async () => {
    await monter();
    racine.querySelector<HTMLElement>('[data-page="12"]')?.click();
    expect(fixture.componentInstance.page()).toBe(12);
  });

  it('ne rend que les graduations proches, même pour des centaines de pages', async () => {
    await monter({ total: 900, page: 450 });
    expect(racine.querySelectorAll('[data-page]')).toHaveLength(33);
  });
});
