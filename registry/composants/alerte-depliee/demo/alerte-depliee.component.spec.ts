import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlerteDeplieeComponent } from '../alerte-depliee.component';

describe('AlerteDeplieeComponent', () => {
  let fixture: ComponentFixture<AlerteDeplieeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AlerteDeplieeComponent);
    for (const [nom, valeur] of Object.entries({ titre: 'Fermé lundi', ...entrees })) {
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

  const bloc = (): HTMLElement => racine.querySelector('[data-etat]') as HTMLElement;

  it('se renroule à la fermeture, puis revient', async () => {
    await monter();
    expect(bloc().dataset['etat']).toBe('ici');
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(bloc().dataset['etat']).toBe('sorti');
    expect(bloc().hasAttribute('inert')).toBe(true);
    fixture.componentRef.setInput('visible', true);
    await fixture.whenStable();
    expect(bloc().dataset['etat']).toBe('ici');
  });

  it('annonce une erreur tout de suite, le reste poliment', async () => {
    await monter({ genre: 'danger', visible: false });
    expect(bloc().dataset['etat']).toBe('attente');
    expect(racine.querySelector('[role="alert"]')).not.toBeNull();
    fixture.componentRef.setInput('genre', 'succes');
    await fixture.whenStable();
    expect(racine.querySelector('[role="status"]')).not.toBeNull();
  });
});
