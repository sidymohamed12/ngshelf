import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CasesCascadeComponent } from '../cases-cascade.component';

describe('CasesCascadeComponent', () => {
  let fixture: ComponentFixture<CasesCascadeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(CasesCascadeComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Tout',
      options: ['A', 'B', 'C'],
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

  const cases = (): HTMLInputElement[] => [...racine.querySelectorAll('input')];

  it('coche tout, puis passe à moitié quand on en retire une', async () => {
    await monter();
    cases()[0]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.choisies()).toEqual(['A', 'B', 'C']);
    cases()[2]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.choisies()).toEqual(['A', 'C']);
    expect(cases()[0]?.indeterminate).toBe(true);
    cases()[0]?.click();
    await fixture.whenStable();
    expect(cases().every((une) => une.checked)).toBe(true);
  });
});
