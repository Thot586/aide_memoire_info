// Module facultatif de la barre de navigation fixe (barre.css). Il mesure la barre : elle change de hauteur avec le texte
// agrandi, la police et la largeur. Il écrit --barre-haut, ce qui reste collé en haut de l'écran, et --barre-place, ce
// que la barre prend en haut de la page. Trop haute pour la fenêtre, elle défile avec la page : data-barre="libre".

/** La barre reste collée si elle prend un sixième de la hauteur au plus : 80 px dans une fenêtre de 480 px. */
const PART = 6;

/** Suit une barre. À appeler si la page la crée après son chargement. Rend la fonction qui arrête. */
export function suisLaBarre(barre) {
  const racine = document.documentElement;
  const mesure = () => {
    const place = barre.offsetHeight;
    // Une barre de 2 rangées peut en laisser défiler une : --barre-retrait, que barre.css met dans la position.
    const collee = place + Math.min(0, parseFloat(getComputedStyle(barre).insetBlockStart) || 0);
    const fixe = collee * PART <= racine.clientHeight;
    racine.dataset.barre = fixe ? 'fixe' : 'libre';
    racine.style.setProperty('--barre-haut', `${fixe ? collee : 0}px`);
    racine.style.setProperty('--barre-place', `${place}px`);
  };
  const veille = new ResizeObserver(mesure);
  veille.observe(barre);
  addEventListener('resize', mesure);
  mesure();
  return () => {
    veille.disconnect();
    removeEventListener('resize', mesure);
  };
}

document.querySelectorAll('.barre-fixe').forEach(suisLaBarre);
