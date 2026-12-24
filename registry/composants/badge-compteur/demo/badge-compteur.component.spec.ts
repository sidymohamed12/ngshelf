import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeCompteurComponent } from '../badge-compteur.component';

describe('BadgeCompteurComponent', () => {
  let fixture: ComponentFixture<BadgeCompteurComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BadgeCompteurComponent);
    for (const [nom, valeur] of Object.entries({ nombre: 1, annonce: 'messages', ...entrees })) {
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

  const ici = (): string | undefined => racine.querySelector('[data-ici]')?.textContent?.trim();
  async function compter(nombre: number): Promise<void> {
    fixture.componentRef.setInput('nombre', nombre);
    await fixture.whenStable();
  }

  it('fait rouler le chiffre et plafonne', async () => {
    await monter();
    expect(ici()).toBe('1');
    await compter(2);
    expect(ici()).toBe('2');
    await compter(140);
    expect(ici()).toBe('99+');
    expect(racine.querySelector('[role="status"]')?.textContent).toBe('140 messages');
  });

  it('disparaît à zéro en gardant le dernier chiffre', async () => {
    await monter();
    await compter(0);
    expect(racine.querySelector('[data-present]')).toBeNull();
    expect(ici()).toBe('1');
  });
});
