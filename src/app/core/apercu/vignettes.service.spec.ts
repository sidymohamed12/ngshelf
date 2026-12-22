import { TestBed } from '@angular/core/testing';
import { VIGNETTES_SIMULTANEES_MAX, VignettesService } from './vignettes.service';

describe('VignettesService', () => {
  let service: VignettesService;

  beforeEach(() => {
    service = TestBed.inject(VignettesService);
  });

  it('accorde une place par vignette, jusqu’au maximum', () => {
    for (let i = 0; i < VIGNETTES_SIMULTANEES_MAX; i++) {
      expect(service.reserver(`v${i}`)).toBe(true);
    }
    expect(service.actives).toBe(VIGNETTES_SIMULTANEES_MAX);
    expect(service.reserver('de-trop')).toBe(false);
  });

  it('ne compte pas deux fois la même vignette', () => {
    expect(service.reserver('a')).toBe(true);
    expect(service.reserver('a')).toBe(true);
    expect(service.actives).toBe(1);
  });

  it('rend une place et le signale pour que les vignettes en attente réessayent', () => {
    for (let i = 0; i < VIGNETTES_SIMULTANEES_MAX; i++) service.reserver(`v${i}`);
    const avant = service.liberations();
    service.liberer('v0');
    expect(service.liberations()).toBe(avant + 1);
    expect(service.reserver('de-trop')).toBe(true);
  });

  it('cède la place de la plus ancienne vignette en réserve quand tout est pris', () => {
    for (let i = 0; i < VIGNETTES_SIMULTANEES_MAX; i++) service.reserver(`v${i}`);
    const cederV3 = vi.fn();
    const cederV1 = vi.fn();
    service.mettreEnReserve('v3', cederV3);
    service.mettreEnReserve('v1', cederV1);
    expect(service.reserver('nouvelle')).toBe(true);
    expect(cederV3).toHaveBeenCalledOnce();
    expect(cederV1).not.toHaveBeenCalled();
    expect(service.actives).toBe(VIGNETTES_SIMULTANEES_MAX);
  });

  it('signale une seule fois la mise en réserve, pour que les vignettes en attente réessayent', () => {
    service.reserver('a');
    const avant = service.liberations();
    service.mettreEnReserve('a', vi.fn());
    service.mettreEnReserve('a', vi.fn());
    expect(service.liberations()).toBe(avant + 1);
  });

  it('ne reprend pas la place d’une vignette revenue à l’écran', () => {
    for (let i = 0; i < VIGNETTES_SIMULTANEES_MAX; i++) service.reserver(`v${i}`);
    const ceder = vi.fn();
    service.mettreEnReserve('v0', ceder);
    expect(service.reserver('v0')).toBe(true);
    expect(service.reserver('nouvelle')).toBe(false);
    expect(ceder).not.toHaveBeenCalled();
  });

  it('ignore la libération d’une vignette qui n’a pas de place', () => {
    const avant = service.liberations();
    service.liberer('inconnue');
    expect(service.liberations()).toBe(avant);
  });
});
