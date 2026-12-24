import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LIBELLES_TYPE, TEXTES, libelleCompte } from '@core/i18n/textes.fr';
import { MotionService } from '@core/motion/motion.service';
import { cheminCategorie, cheminType } from '@core/registre/chemins';
import { RegistreService } from '@core/registre/registre.service';
import { IconeComponent } from '@shared/components/icone/icone.component';
import { Categorie, TypeRessource } from '@shared/models/taxonomie.model';
import { classeCategorie } from '@shared/utils/taxonomie-affichage';

/** Part de la largeur visible parcourue par une flèche : le dernier type vu reste à l'écran. */
const PART_DEFILEMENT = 0.8;
/** Écart toléré aux bords : les largeurs fractionnaires n'y tombent pas toujours juste. */
const TOLERANCE_PX = 2;

function centrer(piste: HTMLElement, lien: HTMLElement): void {
  piste.scrollLeft = lien.offsetLeft - (piste.clientWidth - lien.offsetWidth) / 2;
}

/**
 * Types d'une catégorie sur une seule ligne, du plus fourni au moins fourni : de vrais liens vers leurs pages
 * (ADR 0004). La ligne défile au doigt, au clavier et aux flèches ; ses bords se fondent quand il reste des types.
 */
@Component({
  selector: 'app-rail-types',
  imports: [RouterLink, IconeComponent],
  templateUrl: './rail-types.component.html',
  host: { class: 'ngs-container block', '[class]': 'classe()' },
})
export class RailTypesComponent {
  readonly categorie = input.required<Categorie>();
  /** Type de la page ouverte ; absent sur la page de la catégorie. */
  readonly actif = input<TypeRessource>();

  readonly #registre = inject(RegistreService);
  readonly #motion = inject(MotionService);
  private readonly piste = viewChild<ElementRef<HTMLElement>>('piste');

  protected readonly textes = TEXTES.pages.listes;
  protected readonly classe = computed(() => classeCategorie(this.categorie()));
  /** Types qui ont au moins une page : ceux-là seulement sont des liens (les autres ne sont pas prérendus). */
  protected readonly liens = computed(() => {
    const categorie = this.categorie();
    const { categories, types } = this.#registre.compteurs;
    const entrees = this.#registre
      .typesNonVides(categorie)
      .map((type) => ({
        type: type as TypeRessource | undefined,
        libelle: LIBELLES_TYPE[type],
        chemin: cheminType(categorie, type),
        compte: types[type] ?? 0,
      }))
      .sort((a, b) => b.compte - a.compte);
    const tous = {
      type: undefined,
      libelle: this.textes.typesTous,
      chemin: cheminCategorie(categorie),
      compte: categories[categorie] ?? 0,
    };
    return [tous, ...entrees].map((lien) => ({
      ...lien,
      nomAccessible: `${lien.libelle} (${libelleCompte(lien.compte)})`,
    }));
  });

  protected readonly resteAvant = signal(false);
  protected readonly resteApres = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const piste = this.piste()?.nativeElement;
      if (!piste || typeof ResizeObserver === 'undefined') return;
      const observateur = new ResizeObserver(() => this.mesurer());
      observateur.observe(piste);
      destroyRef.onDestroy(() => observateur.disconnect());
    });
    // Le type ouvert est amené dans la ligne, sans toucher au défilement de la page.
    afterRenderEffect(() => {
      this.actif();
      const piste = this.piste()?.nativeElement;
      const lien = piste?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!piste || !lien) return;
      centrer(piste, lien);
      this.mesurer();
    });
  }

  protected mesurer(): void {
    const piste = this.piste()?.nativeElement;
    if (!piste) return;
    const reste = piste.scrollWidth - piste.clientWidth - piste.scrollLeft;
    this.resteAvant.set(piste.scrollLeft > TOLERANCE_PX);
    this.resteApres.set(reste > TOLERANCE_PX);
  }

  /** Au clavier, un type à moitié caché par le bord revient en entier (pas au clic : il se déroberait sous le pointeur). */
  protected montrer(evenement: FocusEvent): void {
    const piste = this.piste()?.nativeElement;
    const lien = evenement.target;
    if (piste && lien instanceof HTMLElement && lien.matches(':focus-visible'))
      centrer(piste, lien);
  }

  protected defiler(sens: 1 | -1): void {
    const piste = this.piste()?.nativeElement;
    piste?.scrollBy({
      left: sens * piste.clientWidth * PART_DEFILEMENT,
      behavior: this.#motion.mouvementReduit() ? 'auto' : 'smooth',
    });
  }
}
