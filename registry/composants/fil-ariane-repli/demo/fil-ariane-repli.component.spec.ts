import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FilArianeRepliComponent } from '../fil-ariane-repli.component';

describe('FilArianeRepliComponent', () => {
  let fixture: ComponentFixture<FilArianeRepliComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FilArianeRepliComponent);
    for (const [nom, valeur] of Object.entries({
      niveaux: [
        { libelle: 'Accueil', href: '/' },
        { libelle: 'Jardin', href: '/j' },
        { libelle: 'Outils', href: '/o' },
        { libelle: 'Sécateur' },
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

  const inertes = (): number => racine.querySelectorAll('li[inert]').length;

  it('range les niveaux du milieu et les ressort', async () => {
    await monter();
    expect(inertes()).toBe(2);
    expect(racine.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('Sécateur');
    const bouton = racine.querySelector('button');
    bouton?.click();
    await fixture.whenStable();
    expect(inertes()).toBe(0);
    expect(bouton?.getAttribute('aria-expanded')).toBe('true');
    bouton?.click();
    await fixture.whenStable();
    expect(inertes()).toBe(2);
  });

  it('reste entier quand le chemin est court', async () => {
    await monter({ visibles: 4 });
    expect(racine.querySelector('button')).toBeNull();
    expect(inertes()).toBe(0);
  });
});
