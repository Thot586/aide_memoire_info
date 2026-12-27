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

/** Une sonde de 100svh et 1rem suit la place réellement disponible et le grossissement du texte. */
const sonde = document.createElement('div');
sonde.style.cssText = 'position:fixed;inset:0 auto auto 0;visibility:hidden;inline-size:1rem;block-size:100vh;block-size:100svh';
document.body.append(sonde);

function tient(premier, hauteur, petite) {
  if (Math.floor(premier.getBoundingClientRect().bottom + scrollY) > hauteur) return false;
  // Sur une carte, l'image peut tenir alors que deux noms se recouvrent. On mesure les vraies zones tactiles.
  const cibles = [];
  for (const lien of premier.querySelectorAll('[data-ec-cible]')) {
    const r = lien.getBoundingClientRect();
    if (!r.width || !r.height || r.left < 0 || r.right > document.documentElement.clientWidth ||
        cibles.some(b => r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom)) return false;
    cibles.push(r);
  }
  return [...premier.querySelectorAll('.ec-image')].every((image) => {
    const { width, height } = image.getBoundingClientRect();
    return width === 0 || Math.min(width, height) >= petite;
  });
}

/** Choisit la présentation de chaque premier écran. À rappeler si la page change ses choix sans se recharger. */
export function regleLEcran() {
  const hauteur = sonde.offsetHeight || innerHeight;
  const petite = IMAGE_LISIBLE * parseFloat(getComputedStyle(document.documentElement).fontSize) - 1;
  for (const premier of document.querySelectorAll(PREMIER)) {
    // Une carte peut demander une liste déroulante en dernier recours. Les autres pages gardent le mode ample.
    let choisi = Number(premier.dataset.ecRepli) || 0;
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

// Quand seule l'adresse du navigateur se replie, 100svh reste stable. Ne pas essayer les 4 présentations en boucle.
let largeur, hauteur, corps, attente;
function adapte() {
  attente = 0;
  const visible = sonde.offsetHeight;
  if (largeur === document.documentElement.clientWidth && hauteur === visible && corps === sonde.offsetWidth) return;
  largeur = document.documentElement.clientWidth;
  hauteur = visible;
  corps = sonde.offsetWidth;
  regleLEcran();
}
adapte();
function differe() {
  attente ||= requestAnimationFrame(adapte);
}
new ResizeObserver(differe).observe(sonde);
addEventListener('resize', differe);
document.fonts?.ready.then(regleLEcran);
document.fonts?.addEventListener('loadingdone', regleLEcran);
