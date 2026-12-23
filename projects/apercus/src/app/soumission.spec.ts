import { relayerSoumissions } from './soumission';

describe('relayerSoumissions', () => {
  let arreter: () => void;
  let envois: number;

  function poser(html: string): HTMLElement {
    document.body.innerHTML = html;
    document.querySelector('form')?.addEventListener('submit', (evenement) => {
      evenement.preventDefault();
      envois++;
    });
    return document.querySelector('button') as HTMLElement;
  }

  beforeEach(() => {
    envois = 0;
    arreter = relayerSoumissions(document);
  });
  afterEach(() => {
    arreter();
    document.body.replaceChildren();
  });

  it('émet un seul submit au clic sur le bouton d’envoi, sans l’envoi natif', () => {
    const bouton = poser('<form novalidate><button><b>Envoyer</b></button></form>');
    const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
    bouton.querySelector('b')?.dispatchEvent(clic);
    expect(clic.defaultPrevented).toBe(true);
    expect(envois).toBe(1);
  });

  it('respecte la validation native du formulaire', () => {
    poser('<form><input required /><button>Envoyer</button></form>').click();
    expect(envois).toBe(0);
  });

  it('laisse tranquilles les autres boutons', () => {
    poser('<form><button type="button">Ouvrir</button></form>').click();
    expect(envois).toBe(0);
  });
});
