import type {
  DefinitionParametre,
  ParametreReglable,
} from '../../src/app/shared/models/parametre.model.ts';
import { genererTokensCss } from '../../src/app/shared/livraison/livraison.ts';
import type { DesignContrat } from '../../src/app/shared/livraison/livraison.ts';
import type { FichiersRessource } from './sources.ts';
import { fichiersVariante } from './sources.ts';

/**
 * Sources de l'application d'aperçus (ADR 0003, 0008, 0010), assemblées depuis le registre : pour chaque
 * ressource, EXACTEMENT les fichiers de la variante Tailwind que le visiteur copie, plus la scène de
 * démonstration (`demo/`, jamais livrée). L'aperçu prouve donc ce qui est copié. Fonction pure : le
 * chemin relatif de chaque fichier vers son contenu.
 */

export interface RessourceApercu {
  readonly slug: string;
  /** Titre français (titre de l'aperçu). */
  readonly titre?: string;
  readonly avecMotion: boolean;
  /** Paramètres réglables du meta.json (ADR 0014) : la liste blanche de l'aperçu. */
  readonly parametres?: readonly ParametreReglable[];
  readonly fichiers: FichiersRessource;
}

/** Un design du registre, tel que l'aperçu le relit dans l'URL. */
export type DesignApercu = DesignContrat & { readonly slug: string };

export const FICHIER_SCENE = 'demo/demo.component.ts';
const PREFIXE_DEMO = 'demo/';

function infos(ressources: readonly RessourceApercu[]): string[] {
  return [...ressources]
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map((r) => {
      const info = { titre: r.titre ?? r.slug };
      return `  '${r.slug}': ${JSON.stringify(info)},`;
    });
}

/** Retire ce que l'aperçu ne lit pas (libellés, pas, unité) : seule la fiche s'en sert. */
function definition(p: ParametreReglable): DefinitionParametre {
  if (p.genre === 'interrupteur') return { nom: p.nom, genre: p.genre, defaut: p.defaut };
  if (p.genre === 'nombre') {
    return { nom: p.nom, genre: p.genre, min: p.min, max: p.max, defaut: p.defaut };
  }
  const options = p.options.map(({ valeur }) => ({ valeur }));
  return { nom: p.nom, genre: p.genre, options, defaut: p.defaut };
}

function scenes(ressources: readonly RessourceApercu[], designs: readonly DesignApercu[]): string {
  const slugs = ressources.map((r) => r.slug).sort();
  const entrees = slugs.map(
    (slug) =>
      `  '${slug}': () => import('./${slug}/scene.component').then((m) => m.SceneComponent),`,
  );
  return [
    '// Généré par scripts/registre : ne pas modifier.',
    "import type { Type } from '@angular/core';",
    "import type { DesignContrat } from '@shared/livraison/livraison';",
    '',
    `export const SLUGS_APERCUS = [${slugs.map((s) => `'${s}'`).join(', ')}] as const;`,
    '',
    'export type SlugApercu = (typeof SLUGS_APERCUS)[number];',
    '',
    'export const SCENES_APERCUS: Record<SlugApercu, () => Promise<Type<unknown>>> = {',
    ...entrees,
    '};',
    '',
    "/** Les designs du registre : valeurs relues de l'URL (design de la case). */",
    'export const DESIGNS_APERCUS: readonly (DesignContrat & { slug: string })[] = ' +
      `${JSON.stringify(designs)};`,
    '',
  ].join('\n');
}

/**
 * Enveloppe d'une scène : elle apporte les seules classes Tailwind de sa ressource. Une feuille unique pour
 * tout le catalogue serait dans le lot initial et grossirait à chaque ressource.
 */
const SCENE = [
  '// Généré par scripts/registre : ne pas modifier.',
  "import { Component, ViewEncapsulation } from '@angular/core';",
  "import { DemoComponent } from './demo/demo.component';",
  '',
  '@Component({',
  "  selector: 'ngs-scene',",
  '  imports: [DemoComponent],',
  // Un élément personnalisé est « inline » : sans largeur, la pièce qu'il contient retombe à 0.
  '  template: \'<ngs-demo style="display: block; width: 100%" />\',',
  "  styleUrl: './scene.component.css',",
  '  encapsulation: ViewEncapsulation.None,',
  '})',
  'export class SceneComponent {}',
  '',
].join('\n');

const STYLE_SCENE = [
  '/* Généré par scripts/registre : ne pas modifier. */',
  "@reference '../../styles.css';",
  "@import 'tailwindcss/utilities.css' layer(utilities) source(none);",
  "@source './**/*.{html,ts}';",
  '',
].join('\n');

/** Réglages et titres : hors de scenes.ts, donc hors du lot initial, qui sinon grossit à chaque ressource. */
function reglages(ressources: readonly RessourceApercu[]): string {
  const parametres = ressources
    .filter((r) => (r.parametres?.length ?? 0) > 0)
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map((r) => `  '${r.slug}': ${JSON.stringify(r.parametres?.map(definition))},`);
  return [
    '// Généré par scripts/registre : ne pas modifier.',
    "import type { DefinitionParametre } from '@shared/models/parametre.model';",
    '',
    '/** Paramètres réglables par ressource (meta.json) : la liste blanche des réglages reçus. */',
    'export const PARAMETRES_APERCUS: Readonly<Record<string, readonly DefinitionParametre[]>> = {',
    ...parametres,
    '};',
    '',
    '/** Titre de chaque ressource : titre de la page de l’aperçu. */',
    'export const INFOS_APERCUS: Readonly<Record<string, { titre: string }>> = {',
    ...infos(ressources),
    '};',
    '',
  ].join('\n');
}

/** Ce qui est commun à toutes les ressources : design de départ, pont Tailwind, nom du site, designs. */
export interface ContexteApercus {
  readonly design: DesignContrat;
  readonly pont: string;
  readonly nomSite: string;
  readonly designs?: readonly DesignApercu[];
}

export function construireApercus(
  ressources: readonly RessourceApercu[],
  contexte: ContexteApercus,
): ReadonlyMap<string, string> {
  const { design, pont, nomSite, designs = [] } = contexte;
  const sorties = new Map<string, string>();
  for (const { slug, avecMotion, fichiers } of ressources) {
    for (const fichier of fichiersVariante(fichiers, 'tailwind', avecMotion)) {
      sorties.set(`${slug}/${fichier.nom}`, `${fichier.code}\n`);
    }
    for (const [chemin, contenu] of Object.entries(fichiers)) {
      if (chemin.startsWith(PREFIXE_DEMO)) sorties.set(`${slug}/${chemin}`, contenu);
    }
    sorties.set(`${slug}/scene.component.ts`, SCENE);
    sorties.set(`${slug}/scene.component.css`, STYLE_SCENE);
  }
  sorties.set('scenes.ts', scenes(ressources, designs));
  sorties.set('reglages.ts', reglages(ressources));
  sorties.set('ngshelf-theme.css', pont);
  sorties.set('tokens.css', genererTokensCss({ nomSite, titreRessource: 'aperçu', design }));
  return sorties;
}
