import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InterrupteurPancarteComponent } from '../interrupteur-pancarte.component';

describe('InterrupteurPancarteComponent', () => {
  let fixture: ComponentFixture<InterrupteurPancarteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(InterrupteurPancarteComponent);
    for (const [nom, valeur] of Object.entries({ libelle: 'Boutique ouverte', ...entrees })) {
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

  const bouton = (): HTMLButtonElement => racine.querySelector('button') as HTMLButtonElement;
  const tour = (): number => Number.parseFloat(bouton().style.getPropertyValue('--tour'));

  it('se retourne, puis s’arrête sur la bonne face', async () => {
    await monter();
    expect(tour()).toBe(180);
    bouton().click();
    await fixture.whenStable();
    expect(bouton().getAttribute('aria-checked')).toBe('true');
    await vi.waitFor(() => {
      expect(tour()).toBe(0);
      expect(Number.parseFloat(bouton().style.getPropertyValue('--fil'))).toBe(0);
    }, 9000);
  }, 10000);

  it('change de face d’un coup sans mouvement', async () => {
    await monter({ animations: false });
    bouton().click();
    await fixture.whenStable();
    expect(tour()).toBe(0);
  });
});
