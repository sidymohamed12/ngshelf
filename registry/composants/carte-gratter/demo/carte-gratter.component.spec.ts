import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarteGratterComponent } from '../carte-gratter.component';

@Component({
  selector: 'ngs-test',
  imports: [CarteGratterComponent],
  template: `
    <ngs-carte-gratter [animations]="false" [seuil]="50" [(grattee)]="grattee">
      <p>Code PAGE20</p>
    </ngs-carte-gratter>
  `,
})
class TestComponent {
  readonly grattee = signal(false);
}

describe('CarteGratterComponent', () => {
  let fixture: ComponentFixture<TestComponent>;
  let racine: HTMLElement;

  beforeEach(async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 400, 200),
    );
    fixture = TestBed.createComponent(TestComponent);
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  });
  afterEach(() => {
    racine.remove();
    vi.restoreAllMocks();
  });

  const contenu = (): HTMLElement => racine.querySelector('[tabindex="-1"]') as HTMLElement;
  function pointer(type: string, clientX: number, clientY: number): void {
    racine
      .querySelector('canvas')
      ?.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }));
  }

  it('cache le contenu aux lecteurs d’écran tant que la carte n’est pas grattée', () => {
    expect(contenu().getAttribute('aria-hidden')).toBe('true');
    expect(contenu().hasAttribute('inert')).toBe(true);
  });

  it('se découvre une fois la part voulue grattée, pas avant', async () => {
    pointer('pointermove', 200, 100);
    pointer('pointerdown', 0, 20);
    pointer('pointermove', 400, 20);
    expect(fixture.componentInstance.grattee()).toBe(false);
    for (const y of [60, 100, 140]) {
      pointer('pointermove', 400, y);
      pointer('pointermove', 0, y);
    }
    expect(fixture.componentInstance.grattee()).toBe(true);
    await fixture.whenStable();
    expect(contenu().hasAttribute('aria-hidden')).toBe(false);
  });

  it('se découvre au bouton, passe le focus au contenu, puis accepte une pellicule neuve', async () => {
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.grattee()).toBe(true);
    expect(document.activeElement).toBe(contenu());
    fixture.componentInstance.grattee.set(false);
    await fixture.whenStable();
    expect(contenu().getAttribute('aria-hidden')).toBe('true');
    pointer('pointerdown', 10, 10);
    expect(fixture.componentInstance.grattee()).toBe(false);
  });
});
