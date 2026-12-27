/* Accueil : la recherche, et les familles ouvertes ou fermées selon la place. Sans ce fichier, tout reste ouvert et
   les liens marchent. */
import { regleLEcran } from '../vendor/socle/ecran.js';

const premier = document.querySelector('.ec-premier');
const bloc = document.querySelector('.familles');
const champ = document.getElementById('recherche');
const compte = document.querySelector('.compte');
const familles = [...bloc.querySelectorAll('.famille')];
let famillesAvantRecherche;

/** Forme de recherche : sans accents ni majuscules, apostrophe droite. */
function forme(texte) {
    return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/œ/gi, 'oe').replace(/’/g, "'").toLowerCase();
}

function ouvre(oui) {
    bloc.classList.toggle('plie', !oui);
    familles.forEach(famille => { famille.open = oui; });
    regleLEcran();
}

/** Les 36 noms restent ouverts s'ils tiennent dans le premier écran. */
function range() {
    ouvre(true);
    if (premier.offsetHeight > parseFloat(getComputedStyle(premier).minHeight) + 1) ouvre(false);
}

const fiches = n => (n === 1 ? '1\u00a0fiche' : `${n}\u00a0fiches`);

function cherche() {
    const mots = forme(champ.value.trim());
    if (mots && !famillesAvantRecherche) {
        famillesAvantRecherche = familles.map(famille => famille.open);
    }
    let total = 0;
    for (const famille of familles) {
        const nom = famille.querySelector('h2').textContent;
        let trouves = 0;
        for (const ligne of famille.querySelectorAll('li')) {
            const lien = ligne.firstElementChild;
            ligne.hidden = !forme(`${lien.textContent} ${lien.title} ${nom}`).includes(mots);
            if (!ligne.hidden) trouves += 1;
        }
        famille.hidden = trouves === 0;
        famille.querySelector('.nombre').textContent = fiches(trouves);
        if (mots) famille.open = trouves > 0;
        total += trouves;
    }
    if (!mots) {
        compte.textContent = '';
        if (famillesAvantRecherche) {
            familles.forEach((famille, index) => { famille.open = famillesAvantRecherche[index]; });
            famillesAvantRecherche = undefined;
        }
    } else {
        compte.textContent = total === 0 ? 'Aucune fiche. Essayez un autre mot.' : fiches(total);
    }
    regleLEcran();
}

// Famille fermée : ses 3 premières fiches en exemple, lues dans la liste.
for (const famille of familles) {
    famille.querySelector('.exemples').textContent =
        [...famille.querySelectorAll('li a')].slice(0, 3).map(lien => lien.textContent).join(', ');
}

document.querySelector('.recherche').hidden = false;
champ.addEventListener('input', cherche);
range();
if (champ.value) cherche();
