/**
 * Envoi des formulaires dans l'aperçu. La sandbox des aperçus n'accorde pas `allow-forms` (ADR 0010), et le
 * navigateur n'émet alors même pas l'événement `submit` : un formulaire de démonstration resterait inerte.
 * Plutôt que d'élargir la sandbox, le clic sur un bouton d'envoi (Entrée dans un champ en produit un aussi)
 * émet ici un `submit` que la ressource traite comme le vrai. Rien ne quitte jamais l'aperçu : un événement
 * émis par script n'envoie pas le formulaire.
 *
 * Retourne la fonction qui retire l'écouteur.
 */
export function relayerSoumissions(document: Document): () => void {
  const surClic = (evenement: MouseEvent): void => {
    if (evenement.defaultPrevented || !(evenement.target instanceof Element)) return;
    const bouton = evenement.target.closest<HTMLButtonElement | HTMLInputElement>(
      'button, input[type="submit"]',
    );
    const formulaire = bouton?.type === 'submit' ? bouton.form : null;
    if (!bouton || !formulaire || bouton.disabled) return;
    evenement.preventDefault();
    if (!formulaire.noValidate && !formulaire.reportValidity()) return;
    formulaire.dispatchEvent(
      new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: bouton }),
    );
  };
  document.addEventListener('click', surClic);
  return () => document.removeEventListener('click', surClic);
}
