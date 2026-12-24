import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InfobulleDefinitionComponent } from '../infobulle-definition.component';

describe('InfobulleDefinitionComponent', () => {
  let fixture: ComponentFixture<InfobulleDefinitionComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(InfobulleDefinitionComponent);
    for (const [nom, valeur] of Object.entries({ definition: 'Cuite sans émail.', ...entrees })) {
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

  const ouverte = (): boolean => racine.querySelector('[data-ouverte]') !== null;

  it('s’ouvre au focus et se ferme avec Échap', async () => {
    await monter();
    const mot = racine.querySelector('button') as HTMLButtonElement;
    mot.focus();
    await fixture.whenStable();
    expect(ouverte()).toBe(true);
    mot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(ouverte()).toBe(false);
  });

  it('décrit le mot aux lecteurs d’écran', async () => {
    await monter();
    const id = racine.querySelector('button')?.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(id)?.textContent?.trim()).toBe('Cuite sans émail.');
  });
});
