import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClassementCoursesComponent } from '../classement-courses.component';

describe('ClassementCoursesComponent', () => {
  let fixture: ComponentFixture<ClassementCoursesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ClassementCoursesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Classement',
      periodes: ['2025', '2026'],
      lignes: [
        { nom: 'A', valeurs: [10, 20] },
        { nom: 'B', valeurs: [5, 40] },
      ],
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

  const rangs = (): (string | undefined)[] =>
    [...racine.querySelectorAll<HTMLElement>('[style*="--rang"]')].map(({ style }) =>
      style.getPropertyValue('--rang'),
    );

  it('fait passer devant celui qui double', async () => {
    await monter();
    expect(rangs()).toEqual(['0', '1']);
    racine.querySelectorAll('button')[1]?.click();
    await vi.waitFor(() => expect(rangs()).toEqual(['1', '0']), 4000);
    expect(racine.querySelector('ol')?.textContent?.trim()).toMatch(/^B : 40/);
  });

  it('change d’un coup sans mouvement', async () => {
    await monter({ animations: false, actif: 1 });
    expect(rangs()).toEqual(['1', '0']);
  });
});
