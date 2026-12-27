// Retour et « i » (naviguer.css). À charger une fois par page : tout passe par la page entière, une barre ou une
// fenêtre créée ensuite marche aussi.
//
// Retour : l'adresse du lien est la page parente. Si la personne vient d'une autre page du même site, le lien la ramène
// à cette page, là où elle l'avait laissée, comme le retour du navigateur. Sinon il remonte à la page parente : il ne
// fait jamais quitter le site. Le site est le dossier du lien d'accueil, ou celui que donne data-site.

/** L'adresse de l'entrée d'avant, sur ce domaine. Un navigateur d'avant 2026 ne donne que la page qui a mené ici. */
function adresseDAvant() {
  const { navigation } = window;
  if (!navigation?.currentEntry) return document.referrer;
  return navigation.entries()[navigation.currentEntry.index - 1]?.url ?? '';
}

function revient(evenement, lien) {
  if (evenement.defaultPrevented || evenement.button || evenement.ctrlKey || evenement.metaKey || evenement.shiftKey) return;
  const accueil = document.querySelector('a.barre-accueil');
  const site = new URL(lien.dataset.site ?? '.', lien.dataset.site ? location.href : (accueil?.href ?? lien.href)).href;
  const vientDuSite = adresseDAvant().startsWith(site);
  // Remonter d'un étage remplace la page : sinon le retour suivant redescendrait. Un navigateur qui ne dit pas ce qui
  // précède suit le lien tel quel.
  if (!vientDuSite && !window.navigation?.currentEntry) return;
  evenement.preventDefault();
  if (vientDuSite) history.back();
  else location.replace(lien.href);
}

function explique(touche, ouverte) {
  touche.setAttribute('aria-expanded', String(ouverte));
  document.getElementById(touche.getAttribute('aria-controls')).hidden = !ouverte;
}

// Sans page (un site qui écrit ses pages à l'avance), il n'y a rien à écouter.
globalThis.document?.addEventListener('click', (evenement) => {
  const geste = evenement.target.closest?.('a.barre-retour, .fenetre-info');
  if (geste?.matches('a')) revient(evenement, geste);
  else if (geste) explique(geste, geste.getAttribute('aria-expanded') !== 'true');
});

// Une fenêtre rouverte part sans explication ouverte : `close` pour un <dialog>, `toggle` pour un popover.
function replie(evenement) {
  if (evenement.newState === 'open') return;
  evenement.target.querySelectorAll?.('.fenetre-info[aria-expanded="true"]').forEach((t) => explique(t, false));
}
globalThis.document?.addEventListener('close', replie, true);
globalThis.document?.addEventListener('toggle', replie, true);

/** Un panneau qui n'est ni un <dialog> ni un popover : le geste « retour » d'Android et Échap le ferment, sans quitter
    la page. À appeler à l'ouverture. Rend la fonction à appeler quand le panneau se ferme autrement. */
export function quandOnFerme(ferme) {
  if (!globalThis.CloseWatcher) return () => {};
  const veille = new CloseWatcher();
  veille.onclose = ferme;
  return () => veille.destroy();
}
