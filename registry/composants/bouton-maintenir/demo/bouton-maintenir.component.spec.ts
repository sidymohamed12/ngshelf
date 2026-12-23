import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoutonMaintenirComponent } from '../bouton-maintenir.component';

describe('BoutonMaintenirComponent', () => {
  let fixture: ComponentFixture<BoutonMaintenirComponent>;
  let racine: HTMLElement;
  let confirmations: number;
  /** Images d'animation jouées à la main sur une horloge du test. */
  let rappels: FrameRequestCallback[];
  let horloge: number;

  beforeEach(async () => {
    rappels = [];
    horloge = 0;
    confirmations = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    fixture = TestBed.createComponent(BoutonMaintenirComponent);
    fixture.componentRef.setInput('libelle', 'Supprimer');
    fixture.componentRef.setInput('libelleFait', 'Supprimé');
    fixture.componentRef.setInput('duree', 800);
    fixture.componentInstance.confirme.subscribe(() => confirmations++);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });
  afterEach(() => vi.restoreAllMocks());

  function avancer(ms: number): void {
    for (let t = 0; t < ms; t += 16) {
      horloge += 16;
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(horloge);
    }
  }
  const bouton = (): HTMLButtonElement => racine.querySelector('button') as HTMLButtonElement;
  const envoyer = (type: string): boolean => bouton().dispatchEvent(new MouseEvent(type));
  const touche = (type: string, key: string, repeat = false): void =>
    void bouton().dispatchEvent(new KeyboardEvent(type, { key, repeat, cancelable: true }));

  it('confirme une seule fois, au bout de la durée', async () => {
    envoyer('pointerdown');
    avancer(600);
    expect(confirmations).toBe(0);
    avancer(1200);
    expect(confirmations).toBe(1);
    await fixture.whenStable();
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('Supprimé');
  });

  it('se vide et n’envoie rien si on relâche trop tôt', () => {
    envoyer('pointerdown');
    avancer(500);
    envoyer('pointerup');
    avancer(1500);
    expect(confirmations).toBe(0);
    expect(rappels).toHaveLength(0);
  });

  it('fonctionne au clavier, touche gardée enfoncée', () => {
    touche('keydown', ' ');
    avancer(300);
    touche('keydown', ' ', true);
    avancer(700);
    expect(confirmations).toBe(1);
    touche('keyup', ' ');
  });

  it('se remplit seul après un clic d’aide technique, et s’arrête au second', () => {
    bouton().click();
    avancer(300);
    bouton().click();
    avancer(1500);
    expect(confirmations).toBe(0);
    bouton().click();
    avancer(1000);
    expect(confirmations).toBe(1);
  });

  it('se réarme quand le parent remet fait à faux, et reste muet si inactif', async () => {
    envoyer('pointerdown');
    avancer(1000);
    await fixture.whenStable();
    fixture.componentInstance.fait.set(false);
    await fixture.whenStable();
    avancer(1000);
    expect(confirmations).toBe(1);
    envoyer('pointerdown');
    avancer(1000);
    expect(confirmations).toBe(2);
    fixture.componentInstance.fait.set(false);
    fixture.componentRef.setInput('inactif', true);
    await fixture.whenStable();
    avancer(1000);
    envoyer('pointerdown');
    avancer(1000);
    expect(confirmations).toBe(2);
  });
});
