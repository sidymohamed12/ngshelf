import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationAnnulerComponent } from '../notification-annuler.component';

describe('NotificationAnnulerComponent', () => {
  let fixture: ComponentFixture<NotificationAnnulerComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NotificationAnnulerComponent);
    for (const [nom, valeur] of Object.entries({
      texte: 'Photo supprimée',
      visible: true,
      duree: 2,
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

  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }));
  afterEach(() => vi.useRealTimers());

  it('suspend le délai au survol, puis expire', async () => {
    await monter();
    const expirer = vi.fn();
    fixture.componentInstance.expirer.subscribe(expirer);
    const zone = racine.firstElementChild as HTMLElement;
    vi.advanceTimersByTime(1500);
    zone.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(5000);
    expect(expirer).not.toHaveBeenCalled();
    zone.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(600);
    expect(expirer).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.visible()).toBe(false);
  });

  it('annule, confirme, puis s’en va', async () => {
    await monter();
    const annuler = vi.fn();
    fixture.componentInstance.annuler.subscribe(annuler);
    racine.querySelector('button')?.click();
    fixture.detectChanges();
    expect(annuler).toHaveBeenCalledTimes(1);
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('annulé');
    vi.advanceTimersByTime(1600);
    expect(fixture.componentInstance.visible()).toBe(false);
  });
});
