// Module facultatif du mot surligné (fenohasina-village/docs/decisions/2026-12-05-registre-des-fiches.md, « Les
// mots surlignés »). Sans lui, le mot marche avec mot.css seul : la définition au survol et au clavier, et un clic
// mène à la page du mot. Avec lui :
// - Échap referme la définition ouverte, sans déplacer le curseur du clavier. Elle se rouvre au prochain survol ou
//   au prochain passage du curseur ;
// - au doigt, le 1er appui ouvre la définition, avec « Lire l'entrée » dessous ; un appui ailleurs la referme ;
// - quand la page a un carnet des mots, un clic, « Lire l'entrée » ou Entrée ouvrent l'entrée du mot dans le carnet,
//   par-dessus la page. Le carnet lit la page du mot sur le même site et n'en prend que l'entrée. Sans carnet, ou si
//   la lecture échoue, le lien mène à la page du mot.

const MOT = '.mot';
const DEFINITION = ':scope > [role="tooltip"]';
const CARNET = 'dialog.carnet-des-mots';
/** Une page qui ne vient pas dans ce délai, en millisecondes, s'ouvre en entier, comme sans programme. */
const ATTENTE = 8000;

/** Le mot qui contient la cible d'un événement, s'il y en a un. */
function motDe(cible) {
  return cible instanceof Element ? cible.closest(MOT) : null;
}

/**
 * Vrai si le dernier geste venait du clavier. La touche qu'on presse montre aussitôt le curseur du clavier, et la
 * définition du mot qui l'a : ce qui compte est ce que le visiteur voyait avant la touche.
 */
let auClavier = false;

/** Vrai si la définition du mot se voyait avant la touche : au doigt, au survol, ou au curseur du clavier déjà montré. */
function seVoyait(mot, clavierAvant) {
  if (mot.hasAttribute('data-ferme')) return false;
  if (mot.hasAttribute('data-au-doigt')) return true;
  if (mot.matches(':hover') && matchMedia('(hover: hover)').matches) return true;
  return clavierAvant && mot.matches(':focus-visible');
}

// ---- Échap

document.addEventListener(
  'keydown',
  (evenement) => {
    const clavierAvant = auClavier;
    auClavier = true;
    if (evenement.key !== 'Escape') return;
    let ouverte = false;
    for (const mot of document.querySelectorAll(`${MOT}:hover, ${MOT}:focus-visible, ${MOT}[data-au-doigt]`)) {
      ouverte ||= seVoyait(mot, clavierAvant);
      mot.setAttribute('data-ferme', '');
      mot.removeAttribute('data-au-doigt');
    }
    if (auDoigt !== null && !auDoigt.hasAttribute('data-au-doigt')) auDoigt = null;
    // Une définition ouverte se ferme d'abord : le carnet, ou une autre feuille, attend le 2e Échap.
    if (ouverte) evenement.preventDefault();
  },
  true,
);

// Quitter le mot, à la souris ou au clavier, efface la fermeture : la prochaine visite rouvre la définition.
function rouvrePlusTard(evenement) {
  const mot = motDe(evenement.target);
  if (mot === null || mot.contains(evenement.relatedTarget)) return;
  mot.removeAttribute('data-ferme');
}

document.addEventListener('pointerout', rouvrePlusTard);
document.addEventListener('focusout', rouvrePlusTard);

// ---- Au doigt

/**
 * Le dernier appui : du doigt ou non, et sur quel mot. Un clic qui suit un appui du doigt sur le même mot vient du
 * doigt. Un clic sans appui vient du clavier ou d'un lecteur d'écran : il ouvre l'entrée tout de suite.
 */
let appui = { doigt: false, mot: null };
/** Le mot dont la définition est ouverte au doigt. */
let auDoigt = null;

function ouvreAuDoigt(mot) {
  fermeAuDoigt();
  const definition = mot.querySelector(DEFINITION);
  const lire = document.querySelector(CARNET)?.dataset.lire;
  // Le texte de « Lire l'entrée » vient du carnet de la page : mot.css l'écrit sous la définition.
  if (definition !== null && lire) definition.dataset.lire = lire;
  mot.removeAttribute('data-ferme');
  mot.setAttribute('data-au-doigt', '');
  auDoigt = mot;
}

function fermeAuDoigt() {
  auDoigt?.removeAttribute('data-au-doigt');
  auDoigt = null;
}

document.addEventListener(
  'pointerdown',
  (evenement) => {
    appui = { doigt: evenement.pointerType === 'touch', mot: motDe(evenement.target) };
    auClavier = false;
  },
  true,
);

// Un appui levé ailleurs referme la définition. Un doigt qui fait défiler la page ne lève pas d'appui : le
// navigateur l'annule, et la définition reste ouverte pendant qu'on lit.
document.addEventListener(
  'pointerup',
  (evenement) => {
    if (auDoigt !== null && !auDoigt.contains(evenement.target)) fermeAuDoigt();
  },
  true,
);

document.addEventListener('click', (evenement) => {
  const mot = motDe(evenement.target);
  const venu = appui;
  appui = { doigt: false, mot: null };
  if (!(mot instanceof HTMLAnchorElement) || evenement.defaultPrevented) return;
  // Un clic qui ouvre un autre onglet suit le lien, comme partout.
  if (evenement.button !== 0 || evenement.metaKey || evenement.ctrlKey || evenement.shiftKey || evenement.altKey) return;
  if (lecture !== null) {
    evenement.preventDefault();
    return;
  }
  if (venu.doigt && venu.mot === mot && auDoigt !== mot) {
    evenement.preventDefault();
    ouvreAuDoigt(mot);
    return;
  }
  const carnet = document.querySelector(CARNET);
  if (carnet === null || typeof carnet.showModal !== 'function' || new URL(mot.href).origin !== location.origin) return;
  evenement.preventDefault();
  fermeAuDoigt();
  lecture = lisLeMot(carnet, mot).finally(() => {
    lecture = null;
  });
});

// ---- Le carnet des mots

/** Les pages de mots déjà lues, par adresse : « Retour » et une 2e ouverture ne relisent rien. */
const pages = new Map();
/** La lecture en cours. Jusqu'à sa fin, un autre clic sur un mot ne fait rien. */
let lecture = null;
/** Le carnet ouvert : le mot qui l'a ouvert, le fil des mots d'avant, l'entrée montrée, les films mis en pause. */
let ouvert = null;
/** Le retrait de l'entrée d'historique du carnet, après sa fermeture : un nouveau carnet l'attend. */
let retrait = null;
/** Chaque entrée montrée a ses identifiants : ils ne croisent jamais ceux de la page, ni ceux d'avant. */
let rendus = 0;
const prepares = new WeakSet();

async function lisLeMot(carnet, mot) {
  const adresse = sansAncre(mot.href);
  // Un mot du carnet : si le carnet se ferme pendant la lecture, le visiteur a choisi de s'arrêter là.
  const dansLeCarnet = carnet.contains(mot);
  mot.setAttribute('aria-busy', 'true');
  let page = null;
  try {
    page = await pageDe(adresse);
  } catch {
    page = null;
  } finally {
    mot.removeAttribute('aria-busy');
  }
  if (dansLeCarnet && !carnet.open) return;
  const entree = page === null ? null : entreeDe(page, adresse);
  if (entree === null) {
    // La page du mot s'ouvre en entier. Le carnet ouvert a son entrée d'historique : la page du mot la remplace.
    if (carnet.open) location.replace(mot.href);
    else location.assign(mot.href);
    return;
  }
  prepare(carnet);
  if (!carnet.open) {
    if (retrait !== null) await retrait;
    // Un film en cours s'arrête à sa seconde, et repart de là quand le carnet se ferme.
    const films = [...document.querySelectorAll('video, audio')].filter((film) => !film.paused && !carnet.contains(film));
    for (const film of films) film.pause();
    ouvert = { carnet, origine: mot, fil: [], adresse, films, historique: true };
    montre(ouvert, entree);
    // L'adresse de la page ne change pas. Le retour du navigateur ferme le carnet : il retire cette entrée.
    history.pushState({ carnetDesMots: true }, '', location.href);
    carnet.showModal();
    return;
  }
  if (ouvert === null) return;
  const mots = [...carnet.querySelectorAll(`[data-carnet-entree] ${MOT}`)];
  ouvert.fil.push({ adresse: ouvert.adresse, defile: feuilleDe(carnet).scrollTop, rang: mots.indexOf(mot) });
  ouvert.adresse = adresse;
  montre(ouvert, entree);
  carnet.querySelector('[data-carnet-titre]')?.focus();
}

/** Écrit l'entrée dans le carnet : la rubrique dans la tête, le titre, les blocs ; « Retour » s'il y a un mot d'avant. */
function montre({ carnet, fil }, entree) {
  const rubrique = carnet.querySelector('[data-carnet-rubrique]');
  if (rubrique !== null) {
    rubrique.replaceChildren(...entree.rubrique);
    rubrique.hidden = entree.rubrique.length === 0;
  }
  carnet.querySelector('[data-carnet-titre]').textContent = entree.titre;
  carnet.querySelector('[data-carnet-entree]').replaceChildren(...entree.blocs);
  const pied = carnet.querySelector('[data-carnet-pied]');
  if (pied !== null) pied.hidden = fil.length === 0;
  feuilleDe(carnet).scrollTop = 0;
}

/** Ce qui défile dans le carnet : sa feuille. */
function feuilleDe(carnet) {
  return carnet.querySelector('.carnet') ?? carnet;
}

function sansAncre(adresse) {
  const url = new URL(adresse, location.href);
  url.hash = '';
  return url.href;
}

/** La page d'un mot, lue sur le même site. Elle n'est jamais exécutée : le navigateur la range, sans la charger. */
function pageDe(adresse) {
  let page = pages.get(adresse);
  if (page === undefined) {
    page = lisLaPage(adresse);
    pages.set(adresse, page);
    page.catch(() => pages.delete(adresse));
  }
  return page;
}

async function lisLaPage(adresse) {
  const fin = new AbortController();
  const minuterie = setTimeout(() => fin.abort(), ATTENTE);
  try {
    const reponse = await fetch(adresse, { credentials: 'same-origin', signal: fin.signal, headers: { Accept: 'text/html' } });
    if (!reponse.ok || !(reponse.headers.get('Content-Type') ?? '').includes('text/html')) throw new Error(`${reponse.status}`);
    return new DOMParser().parseFromString(await reponse.text(), 'text/html');
  } finally {
    clearTimeout(minuterie);
  }
}

// ---- L'entrée, recopiée

/** Les balises que le carnet recopie. Toute autre balise, et tout ce qu'elle contient, reste dehors. */
const BALISES = new Set(['p', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'div', 'section', 'strong', 'em', 'br', 'span', 'a']);
/** Le titre du carnet est de niveau 2 : les titres de l'entrée descendent d'un niveau. */
const TITRES = { h1: 'h2', h2: 'h3', h3: 'h4', h4: 'h5', h5: 'h6', h6: 'h6' };
const SVG = 'http://www.w3.org/2000/svg';
const CLASSE = /^[a-z][a-z0-9-]*$/;

/**
 * L'entrée d'une page de mot : ce que la page marque. `data-entree-titre` donne le titre ; `data-entree-rubrique`, la
 * ligne de la tête ; chaque `data-entree`, un bloc. Sans titre, la page n'a pas d'entrée : `null`.
 */
function entreeDe(page, adresse) {
  const titre = page.querySelector('[data-entree-titre]')?.textContent.replace(/\s+/g, ' ').trim();
  if (!titre) return null;
  const rubrique = page.querySelector('[data-entree-rubrique]');
  const blocs = [...page.querySelectorAll('[data-entree]')].filter((bloc) => bloc.parentElement?.closest('[data-entree]') == null);
  const racines = [...(rubrique === null ? [] : [rubrique]), ...blocs];
  const rendu = ++rendus;
  const ids = new Map();
  for (const racine of racines) {
    for (const element of [racine, ...racine.querySelectorAll('[id]')]) {
      if (element.id && !ids.has(element.id)) ids.set(element.id, `carnet-${rendu}-${ids.size + 1}`);
    }
  }
  const copie = (noeud) => recopie(noeud, ids, adresse);
  return {
    titre,
    rubrique: rubrique === null ? [] : [...rubrique.childNodes].map(copie).filter((noeud) => noeud !== null),
    blocs: blocs.map(copie).filter((noeud) => noeud !== null),
  };
}

/**
 * Un nœud de la page lue, refait dans cette page. Le texte reste du texte : il n'est jamais lu comme du HTML. Une
 * balise de la liste fermée est refaite avec ses classes, ses identifiants renommés et ses liens vérifiés ; aucun
 * autre attribut ne passe, ni programme, ni style.
 */
function recopie(noeud, ids, adresse) {
  if (noeud.nodeType === Node.TEXT_NODE) return document.createTextNode(noeud.data);
  if (noeud.nodeType !== Node.ELEMENT_NODE || noeud.hasAttribute('hidden')) return null;
  if (noeud.namespaceURI === SVG) return noeud.localName === 'svg' && noeud.classList.contains('picto') ? picto(noeud, adresse) : null;
  const nom = TITRES[noeud.localName] ?? (BALISES.has(noeud.localName) ? noeud.localName : null);
  if (nom === null) return null;
  const element = document.createElement(nom);
  const classes = (noeud.getAttribute('class') ?? '').split(/\s+/).filter((classe) => CLASSE.test(classe));
  if (classes.length) element.className = classes.join(' ');
  if (noeud.id && ids.has(noeud.id)) element.id = ids.get(noeud.id);
  for (const nomDeLien of ['aria-describedby', 'aria-labelledby']) {
    const vers = (noeud.getAttribute(nomDeLien) ?? '').split(/\s+/).filter((id) => ids.has(id)).map((id) => ids.get(id));
    if (vers.length) element.setAttribute(nomDeLien, vers.join(' '));
  }
  if (noeud.getAttribute('role') === 'tooltip') element.setAttribute('role', 'tooltip');
  if (noeud.getAttribute('aria-hidden') === 'true') element.setAttribute('aria-hidden', 'true');
  if (nom === 'a') {
    const vers = adresseSure(noeud.getAttribute('href'), adresse);
    if (vers !== null) element.setAttribute('href', vers);
    if (vers !== null && (noeud.getAttribute('rel') ?? '').split(/\s+/).includes('external')) element.setAttribute('rel', 'external');
  }
  for (const enfant of noeud.childNodes) {
    const copie = recopie(enfant, ids, adresse);
    if (copie !== null) element.append(copie);
  }
  return element;
}

/** Un pictogramme posé par `use`, depuis le fichier de dessins du même site. */
function picto(noeud, adresse) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'picto');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const use of noeud.querySelectorAll('use')) {
    const vers = adresseSure(use.getAttribute('href'), adresse);
    if (vers === null || !vers.startsWith('/')) continue;
    const pose = document.createElementNS(SVG, 'use');
    pose.setAttribute('href', vers);
    svg.append(pose);
  }
  return svg;
}

/**
 * L'adresse d'un lien de la page lue : sur ce site, son chemin ; sur un autre site, en https ou http seulement. Toute
 * autre adresse est retirée : le lien reste du texte.
 */
function adresseSure(valeur, adresse) {
  if (valeur === null) return null;
  let url;
  try {
    url = new URL(valeur, adresse);
  } catch {
    return null;
  }
  if (url.origin === location.origin) return `${url.pathname}${url.search}${url.hash}`;
  return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
}

// ---- Fermer, revenir

/** Les gestes du carnet, posés une fois : « Fermer » et Échap passent par le dialogue, le voile, « Retour ». */
function prepare(carnet) {
  if (prepares.has(carnet)) return;
  prepares.add(carnet);
  carnet.addEventListener('click', (evenement) => {
    if (evenement.target === carnet || (evenement.target instanceof Element && evenement.target.classList.contains('voile'))) carnet.close();
  });
  carnet.querySelector('[data-carnet-retour]')?.addEventListener('click', () => void revient(carnet));
  carnet.addEventListener('close', () => {
    const fini = ouvert;
    ouvert = null;
    if (fini === null) return;
    for (const film of fini.films) film.play().catch(() => {});
    if (fini.historique) retrait = retireLEntree();
    if (fini.origine.isConnected) fini.origine.focus({ preventScroll: true });
  });
}

/** « Retour » : le mot d'avant, là où on l'avait laissé, le curseur sur le mot qui menait plus loin. */
async function revient(carnet) {
  if (ouvert === null || lecture !== null) return;
  const avant = ouvert.fil.pop();
  if (avant === undefined) return;
  const page = await pageDe(avant.adresse).catch(() => null);
  const entree = page === null ? null : entreeDe(page, avant.adresse);
  if (entree === null || ouvert === null) return;
  ouvert.adresse = avant.adresse;
  montre(ouvert, entree);
  feuilleDe(carnet).scrollTop = avant.defile;
  const mot = carnet.querySelectorAll(`[data-carnet-entree] ${MOT}`)[avant.rang];
  (mot ?? carnet.querySelector('[data-carnet-titre]'))?.focus({ preventScroll: true });
}

/** Retire l'entrée d'historique du carnet fermé. Le navigateur le fait plus tard : la promesse dit quand. */
function retireLEntree() {
  return new Promise((fin) => {
    const fait = () => {
      clearTimeout(minuterie);
      removeEventListener('popstate', fait);
      retrait = null;
      fin();
    };
    const minuterie = setTimeout(fait, 1000);
    addEventListener('popstate', fait);
    history.back();
  });
}

// Le retour du navigateur ferme le carnet ouvert : son entrée d'historique est déjà partie.
addEventListener('popstate', () => {
  if (ouvert === null || retrait !== null) return;
  ouvert.historique = false;
  ouvert.carnet.close();
});
