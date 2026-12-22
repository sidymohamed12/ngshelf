import { Service, signal } from '@angular/core';

/**
 * Nombre maximal de vignettes vivantes en même temps (ADR 0015, relevé de 8 à 12 par l'ADR 0017). Chacune est
 * une iframe qui démarre l'application d'aperçus (environ 12 Mo mesurés chacune) : au-delà, les cases restent
 * sur leur icône jusqu'à ce qu'une place se libère. Douze couvrent une fenêtre de 2560 px de large et de
 * 1500 px de haut ; avec huit, les cases en trop restaient sur l'icône sur un grand écran.
 */
export const VIGNETTES_SIMULTANEES_MAX = 12;

/**
 * Répartit les places de vignettes vivantes entre les cases visibles. Une vignette réserve une place
 * quand elle entre dans le viewport et la rend quand elle en sort ou échoue ; `liberations` change à
 * chaque place rendue ou mise en réserve, pour que les vignettes en attente réessayent.
 *
 * Une vignette prête qui sort de l'écran est mise « en réserve » (ADR 0030) : elle garde sa place et son
 * iframe, et ne les cède, la plus ancienne d'abord, que si une case visible en a besoin.
 */
@Service()
export class VignettesService {
  readonly #occupees = new Set<string>();
  /** Vignettes hors écran encore vivantes, de la plus ancienne à la plus récente, et comment les arrêter. */
  readonly #reserve = new Map<string, () => void>();
  readonly #liberations = signal(0);

  readonly liberations = this.#liberations.asReadonly();

  get actives(): number {
    return this.#occupees.size;
  }

  reserver(id: string): boolean {
    if (this.#occupees.has(id)) {
      this.#reserve.delete(id);
      return true;
    }
    if (this.#occupees.size >= VIGNETTES_SIMULTANEES_MAX) this.#cederLaPlusAncienne();
    if (this.#occupees.size >= VIGNETTES_SIMULTANEES_MAX) return false;
    this.#occupees.add(id);
    return true;
  }

  /** La vignette quitte l'écran sans s'arrêter ; `ceder` l'arrête si sa place est demandée. */
  mettreEnReserve(id: string, ceder: () => void): void {
    if (!this.#occupees.has(id) || this.#reserve.has(id)) return;
    this.#reserve.set(id, ceder);
    // Sa place peut être cédée : les cases visibles en attente réessayent.
    this.#liberations.update((n) => n + 1);
  }

  liberer(id: string): void {
    this.#reserve.delete(id);
    if (this.#occupees.delete(id)) this.#liberations.update((n) => n + 1);
  }

  #cederLaPlusAncienne(): void {
    const [premiere] = this.#reserve;
    if (!premiere) return;
    const [id, ceder] = premiere;
    ceder();
    this.liberer(id);
  }
}
