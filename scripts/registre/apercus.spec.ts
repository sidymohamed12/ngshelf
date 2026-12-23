import type { DesignContrat } from '../../src/app/shared/livraison/livraison.ts';
import { construireApercus } from './apercus.ts';

const COMPOSANT = `@Component({
  templateUrl: './barre.component.html',
  /*STYLE*/
})
export class BarreComponent {}
`;

const FICHIERS = {
  'barre.component.ts': COMPOSANT,
  'tailwind/barre.component.html': '<nav class="flex"></nav>\n',
  'tailwind/hote.txt': 'block\n',
  'css/barre.component.html': '<nav class="barre"></nav>\n',
  'css/barre.component.css': '.barre {}\n',
  'demo/demo.component.ts': 'export class DemoComponent {}\n',
  'fiche.json': '{}',
};

const DESIGN = {
  nom: 'Planche',
  clair: Object.fromEntries(
    [
      '--ngs-color-action',
      '--ngs-color-on-action',
      '--ngs-color-surface',
      '--ngs-color-surface-alt',
      '--ngs-color-text',
      '--ngs-color-text-muted',
      '--ngs-color-border',
      '--ngs-color-danger',
      '--ngs-radius',
      '--ngs-density',
      '--ngs-font-family',
      '--ngs-duration',
    ].map((t) => [t, '1']),
  ),
} as unknown as DesignContrat;

describe('construireApercus', () => {
  const sorties = construireApercus([{ slug: 'barre', avecMotion: true, fichiers: FICHIERS }], {
    design: DESIGN,
    pont: '/* pont */',
    nomSite: 'NgShelf',
  });

  it('assemble les fichiers de la variante Tailwind, tels que livrés, et la scène', () => {
    expect([...sorties.keys()].sort()).toEqual([
      'barre/barre.component.html',
      'barre/barre.component.ts',
      'barre/demo/demo.component.ts',
      'barre/scene.component.css',
      'barre/scene.component.ts',
      'ngshelf-theme.css',
      'reglages.ts',
      'scenes.ts',
      'tokens.css',
    ]);
    expect(sorties.get('barre/barre.component.ts')).toContain(
      "host: { class: 'block', '[class.ngs-sans-animation]': '!animations()' },",
    );
    expect(sorties.get('barre/barre.component.html')).toBe('<nav class="flex"></nav>\n');
  });

  it('ne livre jamais la variante CSS dans l’aperçu', () => {
    expect([...sorties.keys()].some((nom) => nom.endsWith('barre.component.css'))).toBe(false);
  });

  it('déclare chaque scène en chargement différé', () => {
    const scenes = sorties.get('scenes.ts') ?? '';
    expect(scenes).toContain("export const SLUGS_APERCUS = ['barre'] as const;");
    expect(scenes).toContain(
      "'barre': () => import('./barre/scene.component').then((m) => m.SceneComponent),",
    );
  });

  it('donne à chaque scène ses seules classes Tailwind, hors du lot initial', () => {
    const style = sorties.get('barre/scene.component.css') ?? '';
    expect(style).toContain('source(none)');
    expect(style).toContain("@source './**/*.{html,ts}';");
    expect(sorties.get('barre/scene.component.ts')).toContain("styleUrl: './scene.component.css'");
  });

  it('déclare les paramètres réglables par ressource, et seulement ceux des ressources qui en ont', () => {
    const avec = construireApercus(
      [
        {
          slug: 'barre',
          avecMotion: false,
          fichiers: FICHIERS,
          parametres: [
            { nom: 'legendes', genre: 'interrupteur', libelle: { fr: 'Légendes' }, defaut: true },
          ],
        },
        { slug: 'autre', avecMotion: false, fichiers: FICHIERS },
      ],
      { design: DESIGN, pont: '', nomSite: 'NgShelf' },
    );
    const reglages = avec.get('reglages.ts') ?? '';
    expect(reglages).toContain('export const PARAMETRES_APERCUS');
    expect(reglages).toContain('\'barre\': [{"nom":"legendes"');
    expect(reglages).not.toContain("'autre': [{");
    expect(reglages, 'les libellés ne servent qu’à la fiche').not.toContain('Légendes');
    expect(avec.get('scenes.ts'), 'le lot initial ne grossit pas').not.toContain('legendes');
  });

  it('charge le même tokens.css et le même pont que ceux livrés', () => {
    expect(sorties.get('tokens.css')).toContain('.dark {');
    expect(sorties.get('ngshelf-theme.css')).toBe('/* pont */');
  });
});
