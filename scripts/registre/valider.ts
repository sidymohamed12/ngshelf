import type { MetaDesign, MetaRessource } from '../../src/app/shared/models/ressource.model.ts';
import type { FichiersRessource } from './sources.ts';
import { validerParametres } from './valider-parametres.ts';
import { validerSources } from './valider-sources.ts';
import { MOMENTS } from '../../src/app/shared/models/motion.model.ts';
import {
  BORNES_APERCU_CASE,
  CATEGORIES,
  RENDUS_APERCU,
  SEGMENT_CATEGORIE,
  TYPES_PAR_CATEGORIE,
} from '../../src/app/shared/models/taxonomie.model.ts';

/**
 * Validation du registre (ADR 0004, « Conséquences ») : tout ce qui est refusé ici fait échouer le build,
 * c'est ce qui empêche le catalogue de se fragmenter. Fonctions pures : la lecture des fichiers est ailleurs.
 */

export type MetaRegistre = MetaRessource | MetaDesign;

/** Dossiers du registre : les catégories du catalogue, plus les designs, internes (thèmes des aperçus, ADR 0032). */
const CATEGORIES_REGISTRE = [...CATEGORIES, 'design'] as const;
export const DOSSIER_REGISTRE = { ...SEGMENT_CATEGORIE, design: 'designs' } as const;

/** Un meta.json lu, avec son emplacement `<segment>/<dossier>` pour les messages d'erreur. */
export interface EntreeBrute {
  readonly chemin: string;
  readonly meta: unknown;
  /** Autres fichiers du dossier (code, gabarits, fiche.json), chemins relatifs ; absents pour un design. */
  readonly fichiers?: FichiersRessource;
}

export interface ResultatValidation {
  readonly metas: readonly MetaRegistre[];
  readonly erreurs: readonly string[];
}

const MAX_TAGS = 8;
const MAX_DESCRIPTION = 160;
const STATUTS = ['provisoire', 'publie', 'deprecie'];
const VARIANTES = ['tailwind', 'css'];
const TOKENS_CONTRAT = [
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
];

const MOTIF_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MOTIF_TAG = /^[a-z0-9à-ÿ]+(-[a-z0-9à-ÿ]+)*$/;
const MOTIF_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MOTIF_VERSION = /^\d+\.\d+$/;

const CLES_COMMUNES = [
  'schema',
  'slug',
  'categorie',
  'titre',
  'description',
  'tags',
  'contratTokens',
  'licence',
  'statut',
  'ajouteLe',
];
const CLES_RESSOURCE = [
  ...CLES_COMMUNES,
  'type',
  'variantes',
  'angularMin',
  'auteur',
  'dependances',
  'designsMisEnAvant',
  'motion',
  'parametres',
  'apercuCase',
  'rendu',
  'modifieLe',
  'anciensChemins',
];
const CLES_MOTION = ['resume', 'moments', 'technique', 'rejouer'];
const CLES_DESIGN = [...CLES_COMMUNES, 'valeurs'];

type Objet = Readonly<Record<string, unknown>>;

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estChaine(valeur: unknown): valeur is string {
  return typeof valeur === 'string';
}

function estListeDeChaines(valeur: unknown): valeur is readonly string[] {
  return Array.isArray(valeur) && valeur.every(estChaine);
}

function inclus(liste: readonly string[], valeur: unknown): boolean {
  return estChaine(valeur) && liste.includes(valeur);
}

/** Collecte les erreurs d'une entrée en les préfixant de son chemin. */
class Rapport {
  readonly erreurs: string[] = [];
  readonly #chemin: string;

  constructor(chemin: string) {
    this.#chemin = chemin;
  }

  signaler(message: string): void {
    this.erreurs.push(`${this.#chemin} : ${message}`);
  }
}

function validerCles(meta: Objet, autorisees: readonly string[], rapport: Rapport): void {
  for (const cle of Object.keys(meta)) {
    if (!autorisees.includes(cle)) rapport.signaler(`champ inconnu « ${cle} »`);
  }
}

function validerTexte(valeur: unknown, nom: string, rapport: Rapport, max?: number): void {
  if (!estObjet(valeur) || !estChaine(valeur['fr']) || valeur['fr'].trim() === '') {
    rapport.signaler(`« ${nom} » doit être { "fr": "…" } avec un texte français non vide`);
    return;
  }
  if (valeur['en'] !== undefined && !estChaine(valeur['en'])) {
    rapport.signaler(`« ${nom}.en » doit être un texte`);
  }
  if (max !== undefined && valeur['fr'].length > max) {
    rapport.signaler(`« ${nom}.fr » dépasse ${max} caractères (${valeur['fr'].length})`);
  }
}

interface RegleListe {
  readonly nom: string;
  readonly max: number;
  readonly valide: (element: string) => boolean;
}

function validerListe(valeur: unknown, regle: RegleListe, rapport: Rapport): void {
  const { nom, max, valide } = regle;
  if (!estListeDeChaines(valeur)) {
    rapport.signaler(`« ${nom} » doit être une liste de textes`);
    return;
  }
  if (valeur.length > max) rapport.signaler(`« ${nom} » : ${max} éléments au plus`);
  if (new Set(valeur).size !== valeur.length) rapport.signaler(`« ${nom} » : doublon`);
  for (const element of valeur) {
    if (!valide(element)) {
      rapport.signaler(`« ${nom} » : valeur inconnue ou mal formée « ${element} »`);
    }
  }
}

function validerDate(valeur: unknown, nom: string, rapport: Rapport): void {
  if (!estChaine(valeur) || !MOTIF_DATE.test(valeur) || Number.isNaN(Date.parse(valeur))) {
    rapport.signaler(`« ${nom} » doit être une date AAAA-MM-JJ`);
  }
}

function validerCommun(meta: Objet, rapport: Rapport): void {
  if (meta['schema'] !== 1) rapport.signaler('« schema » doit valoir 1');
  if (!estChaine(meta['slug']) || !MOTIF_SLUG.test(meta['slug'])) {
    rapport.signaler('« slug » doit être en kebab-case (minuscules, chiffres, tirets)');
  }
  validerTexte(meta['titre'], 'titre', rapport);
  validerTexte(meta['description'], 'description', rapport, MAX_DESCRIPTION);
  validerListe(
    meta['tags'],
    { nom: 'tags', max: MAX_TAGS, valide: (t) => MOTIF_TAG.test(t) },
    rapport,
  );
  if (meta['licence'] !== 'MIT') rapport.signaler('« licence » doit valoir « MIT »');
  if (!inclus(STATUTS, meta['statut'])) {
    rapport.signaler(`« statut » doit être l'un de : ${STATUTS.join(', ')}`);
  }
  validerDate(meta['ajouteLe'], 'ajouteLe', rapport);
}

function validerType(meta: Objet, rapport: Rapport): void {
  const categorie = meta['categorie'];
  const type = meta['type'];
  if (categorie !== 'composant' && categorie !== 'bloc' && categorie !== 'template') return;
  if (!estChaine(type)) {
    rapport.signaler('« type » est obligatoire');
  } else if (!TYPES_PAR_CATEGORIE[categorie].some((t) => t === type)) {
    rapport.signaler(`type « ${type} » inconnu dans la catégorie « ${categorie} »`);
  }
}

function validerRejouer(rejouer: unknown, moments: readonly unknown[], rapport: Rapport): void {
  if (!estObjet(rejouer)) {
    rapport.signaler('« motion.rejouer » doit être un objet');
    return;
  }
  for (const cle of Object.keys(rejouer)) {
    if (cle !== 'entree' && cle !== 'sortie') {
      rapport.signaler(`« motion.rejouer » : champ inconnu « ${cle} »`);
    }
  }
  if (rejouer['entree'] !== undefined && rejouer['entree'] !== true) {
    rapport.signaler('« motion.rejouer.entree » doit valoir true');
  }
  if (rejouer['sortie'] !== undefined) {
    if (!estChaine(rejouer['sortie']) || !MOTIF_SLUG.test(rejouer['sortie'])) {
      rapport.signaler('« motion.rejouer.sortie » doit être une classe en kebab-case');
    }
    if (!moments.includes('sortie')) {
      rapport.signaler('« motion.rejouer.sortie » exige « sortie » dans « motion.moments »');
    }
  }
}

/** Le champ `motion` est obligatoire : `null` pour une ressource sans animation propre (ADR 0007). */
function validerMotion(meta: Objet, rapport: Rapport): void {
  if (!('motion' in meta)) {
    rapport.signaler("« motion » est obligatoire (null si la ressource n'a aucune animation)");
    return;
  }
  const motion = meta['motion'];
  if (motion === null) return;
  if (!estObjet(motion)) {
    rapport.signaler('« motion » doit valoir null ou un objet');
    return;
  }
  for (const cle of Object.keys(motion)) {
    if (!CLES_MOTION.includes(cle)) rapport.signaler(`« motion » : champ inconnu « ${cle} »`);
  }
  validerTexte(motion['resume'], 'motion.resume', rapport);
  if (!estChaine(motion['technique']) || motion['technique'].trim() === '') {
    rapport.signaler('« motion.technique » est obligatoire');
  }
  const moments = motion['moments'];
  if (!Array.isArray(moments) || moments.length === 0) {
    rapport.signaler('« motion.moments » doit lister au moins un moment');
  } else {
    for (const moment of moments) {
      if (!inclus(MOMENTS, moment)) {
        rapport.signaler(`« motion.moments » : moment inconnu « ${String(moment)} »`);
      }
    }
  }
  if (motion['rejouer'] !== undefined) {
    validerRejouer(motion['rejouer'], Array.isArray(moments) ? moments : [], rapport);
  }
}

function validerApercuCase(valeur: unknown, rapport: Rapport): void {
  const { min, max } = BORNES_APERCU_CASE;
  if (!estObjet(valeur)) {
    rapport.signaler('« apercuCase » doit être { "largeur": …, "hauteur": … } en pixels');
    return;
  }
  for (const cle of ['largeur', 'hauteur']) {
    const nombre = valeur[cle];
    if (!Number.isInteger(nombre) || (nombre as number) < min || (nombre as number) > max) {
      rapport.signaler(`« apercuCase.${cle} » doit être un entier de ${min} à ${max}`);
    }
  }
  for (const cle of Object.keys(valeur)) {
    if (cle !== 'largeur' && cle !== 'hauteur')
      rapport.signaler(`« apercuCase » : champ inconnu « ${cle} »`);
  }
}

function validerRendu(meta: Objet, rapport: Rapport): void {
  if (!inclus(RENDUS_APERCU, meta['rendu'])) {
    rapport.signaler(`« rendu » doit valoir l'une de ces valeurs : ${RENDUS_APERCU.join(', ')}`);
  }
  if (meta['apercuCase'] !== undefined) {
    rapport.signaler(
      '« rendu » et « apercuCase » sont exclusifs : le rendu fixe la taille de l’aperçu',
    );
  }
}

function validerOptionsPlanche(meta: Objet, rapport: Rapport): void {
  validerMotion(meta, rapport);
  if (meta['apercuCase'] !== undefined) validerApercuCase(meta['apercuCase'], rapport);
  if (meta['rendu'] !== undefined) validerRendu(meta, rapport);
}

function validerDependances(valeur: unknown, rapport: Rapport): void {
  const vide =
    estObjet(valeur) &&
    Array.isArray(valeur['npm']) &&
    valeur['npm'].length === 0 &&
    Array.isArray(valeur['ressources']) &&
    valeur['ressources'].length === 0;
  if (!vide) {
    rapport.signaler(
      '« dependances » doit valoir { "npm": [], "ressources": [] } en v1 (ADR 0004)',
    );
  }
}

function validerRessource(meta: Objet, rapport: Rapport): void {
  validerCles(meta, CLES_RESSOURCE, rapport);
  validerType(meta, rapport);
  validerOptionsPlanche(meta, rapport);
  if (meta['contratTokens'] !== 1 && meta['contratTokens'] !== null) {
    rapport.signaler('« contratTokens » doit valoir 1 ou null');
  }
  const variantes = meta['variantes'];
  if (!estListeDeChaines(variantes) || !VARIANTES.every((v) => variantes.includes(v))) {
    rapport.signaler('« variantes » doit contenir « tailwind » et « css » en v1 (ADR 0002)');
  }
  if (!estChaine(meta['angularMin']) || !MOTIF_VERSION.test(meta['angularMin'])) {
    rapport.signaler('« angularMin » doit ressembler à « 22.0 »');
  }
  if (!estObjet(meta['auteur']) || !estChaine(meta['auteur']['nom'])) {
    rapport.signaler('« auteur.nom » est obligatoire');
  }
  if (meta['modifieLe'] !== undefined) validerDate(meta['modifieLe'], 'modifieLe', rapport);
  validerDependances(meta['dependances'], rapport);
}

function validerParametresReglables(entree: EntreeBrute, meta: Objet, rapport: Rapport): void {
  for (const erreur of validerParametres(meta['parametres'], entree.fichiers)) {
    rapport.signaler(erreur);
  }
}

function validerJeuDeValeurs(
  valeurs: unknown,
  nom: string,
  complet: boolean,
  rapport: Rapport,
): void {
  if (!estObjet(valeurs)) {
    rapport.signaler(`« valeurs.${nom} » est obligatoire`);
    return;
  }
  for (const cle of Object.keys(valeurs)) {
    if (!TOKENS_CONTRAT.includes(cle))
      rapport.signaler(`« valeurs.${nom} » : token inconnu « ${cle} »`);
    else if (!estChaine(valeurs[cle]))
      rapport.signaler(`« valeurs.${nom}.${cle} » doit être un texte`);
  }
  const manquants = complet ? TOKENS_CONTRAT.filter((token) => !(token in valeurs)) : [];
  if (manquants.length > 0) {
    rapport.signaler(`« valeurs.${nom} » : tokens manquants ${manquants.join(', ')}`);
  }
}

function validerDesign(meta: Objet, rapport: Rapport): void {
  validerCles(meta, CLES_DESIGN, rapport);
  if (meta['contratTokens'] !== 1) rapport.signaler('« contratTokens » doit valoir 1');
  if (!estObjet(meta['valeurs'])) {
    rapport.signaler('« valeurs » est obligatoire');
    return;
  }
  validerJeuDeValeurs(meta['valeurs']['clair'], 'clair', true, rapport);
  if (meta['valeurs']['sombre'] !== undefined) {
    validerJeuDeValeurs(meta['valeurs']['sombre'], 'sombre', false, rapport);
  }
}

/** Dossier attendu : `<segment de la catégorie>/<slug>` (ex. blocs/navbar-restaurant). */
function validerEmplacement(meta: Objet, chemin: string, rapport: Rapport): void {
  const categorie = CATEGORIES_REGISTRE.find((c) => c === meta['categorie']);
  if (categorie === undefined) return;
  const attendu = `${DOSSIER_REGISTRE[categorie]}/${String(meta['slug'])}`;
  if (chemin !== attendu) rapport.signaler(`le dossier doit s'appeler « ${attendu} »`);
}

function validerEntree(entree: EntreeBrute): readonly string[] {
  const rapport = new Rapport(entree.chemin);
  const meta = entree.meta;
  if (!estObjet(meta)) {
    rapport.signaler('le fichier doit contenir un objet JSON');
    return rapport.erreurs;
  }
  if (!inclus(CATEGORIES_REGISTRE, meta['categorie'])) {
    rapport.signaler(`« categorie » doit être l'une de : ${CATEGORIES_REGISTRE.join(', ')}`);
    return rapport.erreurs;
  }
  validerCommun(meta, rapport);
  if (meta['categorie'] === 'design') validerDesign(meta, rapport);
  else validerRessource(meta, rapport);
  validerEmplacement(meta, entree.chemin, rapport);
  if (meta['categorie'] !== 'design') {
    for (const erreur of validerSources(entree.fichiers, estObjet(meta['motion']))) {
      rapport.signaler(erreur);
    }
    validerParametresReglables(entree, meta, rapport);
  }
  return rapport.erreurs;
}

/** Slug unique dans tout le registre, et designs mis en avant qui existent. */
function validerCoherence(entrees: readonly EntreeBrute[]): readonly string[] {
  const erreurs: string[] = [];
  const vus = new Map<string, string>();
  const designs = new Set<string>();
  for (const { chemin, meta } of entrees) {
    if (!estObjet(meta) || !estChaine(meta['slug'])) continue;
    const autre = vus.get(meta['slug']);
    if (autre !== undefined)
      erreurs.push(`${chemin} : slug « ${meta['slug']} » déjà utilisé par ${autre}`);
    vus.set(meta['slug'], chemin);
    if (meta['categorie'] === 'design') designs.add(meta['slug']);
  }
  for (const { chemin, meta } of entrees) {
    const mis = estObjet(meta) ? meta['designsMisEnAvant'] : undefined;
    if (!estListeDeChaines(mis)) continue;
    for (const slug of mis.filter((s) => !designs.has(s))) {
      erreurs.push(`${chemin} : design mis en avant « ${slug} » introuvable`);
    }
  }
  return erreurs;
}

export function validerRegistre(entrees: readonly EntreeBrute[]): ResultatValidation {
  const erreurs = [...entrees.flatMap(validerEntree), ...validerCoherence(entrees)];
  if (erreurs.length > 0) return { metas: [], erreurs };
  // Les contrôles ci-dessus garantissent la forme : c'est la seule conversion de `unknown` du script.
  return { metas: entrees.map((e) => e.meta as MetaRegistre), erreurs };
}
