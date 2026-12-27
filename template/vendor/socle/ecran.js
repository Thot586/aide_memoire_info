// Module facultatif de l'essentiel sur un écran (ecran.css). Sans lui, les images cèdent leur place aux textes, et une
// fenêtre trop basse défile. Avec lui, la page essaie ses présentations, de la plus ample à la plus serrée, et garde la
// première qui tient dans la hauteur visible. Rien n'est réglé pour un appareil : la page est mesurée.
// Si aucune ne tient (texte très agrandi), la présentation ample revient, et la page défile avec tout son texte.
// Méthode essayée d'abord sur l'accueil de decider-ensemble, le 27 décembre 2026.

const PREMIER = '.ec-premier';
/** Les présentations écrites dans ecran.css : data-serre, de 0 à 3. */
const NIVEAUX = 4;
/** En rem : une image plus petite ne se comprend pas. La présentation suivante la place mieux, ou la retire. */
const IMAGE_LISIBLE = 2.5;

/** La hauteur que le navigateur laisse à la page, en pixels : 100svh, mesurés. */
function hauteurVisible() {
  const sonde = document.createElement('div');
  sonde.style.cssText = 'position:absolute;visibility:hidden;inline-size:0;block-size:100vh;block-size:100svh';
  document.body.append(sonde);
  const hauteur = sonde.offsetHeight;
  sonde.remove();
  return hauteur || innerHeight;
}

function tient(premier, hauteur, petite) {
  if (Math.floor(premier.getBoundingClientRect().bottom + scrollY) > hauteur) return false;
  return [...premier.querySelectorAll('.ec-image')].every((image) => {
    const { width, height } = image.getBoundingClientRect();
    return width === 0 || Math.min(width, height) >= petite;
  });
}

/** Choisit la présentation de chaque premier écran. À rappeler si la page change ses choix sans se recharger. */
export function regleLEcran() {
  const hauteur = hauteurVisible();
  const petite = IMAGE_LISIBLE * parseFloat(getComputedStyle(document.documentElement).fontSize) - 1;
  for (const premier of document.querySelectorAll(PREMIER)) {
    let choisi = 0;
    for (let niveau = 0; niveau < NIVEAUX; niveau += 1) {
      premier.dataset.serre = String(niveau);
      if (tient(premier, hauteur, petite)) {
        choisi = niveau;
        break;
      }
    }
    premier.dataset.serre = String(choisi);
  }
}

regleLEcran();
addEventListener('resize', regleLEcran);
document.fonts?.addEventListener('loadingdone', regleLEcran);
