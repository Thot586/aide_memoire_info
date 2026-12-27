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

// Lecture sur place. L'appel garde son href de secours. Une même explication peut avoir plusieurs appels.
// Le navigateur ferme le dialogue sur Échap ou Retour système. Aucune entrée d'historique pour la consultation.
function ouvreLecture(evenement, appel) {
  const cadre = document.getElementById(appel.dataset.lecture);
  if (!cadre?.showModal || cadre.open || document.querySelector('dialog[open]')) return;
  if (appel.dataset.extrait) {
    const source = document.getElementById(appel.dataset.extrait);
    const titre = document.getElementById(cadre.getAttribute('aria-labelledby'));
    const corps = cadre.querySelector('[data-contenu]');
    if (!source || !titre || !corps) return;
    titre.textContent = appel.getAttribute('aria-label') || appel.textContent;
    corps.replaceChildren(...Array.from(source.childNodes, noeud => noeud.cloneNode(true)));
    corps.querySelectorAll('[id]').forEach(noeud => noeud.removeAttribute('id'));
  }
  evenement.preventDefault();
  appel.focus({ preventScroll: true });
  cadre.showModal();
  // Le focus d'un lien ne doit pas défiler sous la tête pendant la navigation au clavier.
  const tete = cadre.querySelector('.fenetre-tete');
  const veille = new ResizeObserver(() => {
    if (tete) cadre.style.scrollPaddingBlockStart = tete.offsetHeight + 'px';
  });
  if (tete) veille.observe(tete);
  cadre.scrollTop = 0;
  cadre.addEventListener('close', () => {
    veille.disconnect();
    // Le dialogue a déjà rendu le focus. Entre la fermeture et cet événement,
    // la personne a pu rejoindre un autre lien ou rouvrir le dialogue.
    if (!appel.dataset.extrait || cadre.open || document.activeElement !== appel) return;
    const passage = appel.closest('p, li, th, td') || appel;
    passage.setAttribute('data-reprise', '');
    // Partir sur un autre onglet envoie aussi « blur », mais le lien reste l'élément actif : le repère attend.
    function quitte() {
      if (document.activeElement === appel) return;
      passage.removeAttribute('data-reprise');
      appel.removeEventListener('blur', quitte);
    }
    appel.addEventListener('blur', quitte);
  }, { once: true });
}

globalThis.document?.addEventListener('click', evenement => {
  if (evenement.defaultPrevented || evenement.button || evenement.ctrlKey || evenement.metaKey ||
      evenement.shiftKey || evenement.altKey) return;
  const cible = evenement.target;
  const cadre = cible.closest?.('dialog.fenetre-lecture');
  if (cadre) {
    if (cible.closest('.fenetre-fermer, a[href]')) cadre.close();
    else if (cible === cadre) {
      const r = cadre.getBoundingClientRect();
      if (evenement.clientX < r.left || evenement.clientX > r.right ||
          evenement.clientY < r.top || evenement.clientY > r.bottom) cadre.close();
    }
    return;
  }
  const appel = cible.closest?.('[data-lecture]');
  if (appel) ouvreLecture(evenement, appel);
});

// Un plan de page. Les mesures se font à la mise en page, jamais à chaque mouvement du doigt.
// Le repère n'est pas une annonce en direct : le lecteur d'écran le lit quand la personne rejoint la barre.
function suisLePlan(plan) {
  const sections = [...plan.querySelectorAll('a[href^="#"]')].map(lien => ({
    lien, section: document.getElementById(lien.hash.slice(1)),
  })).filter(entree => entree.section);
  const cadre = plan.closest('dialog');
  const repere = [...document.querySelectorAll('[data-lecture]')]
    .find(appel => appel.dataset.lecture === cadre?.id)?.querySelector('[data-repere]');
  let seuil = 0;
  let actif;
  function indique() {
    const ligne = scrollY + seuil;
    const passees = sections.filter(entree => entree.haut <= ligne);
    const haut = Math.max(...passees.map(entree => entree.haut));
    let choix = passees.find(entree => entree.haut === haut);
    // Des rubriques côte à côte sont lues en même temps : celle que la personne a choisie l'emporte.
    const voulue = passees.find(entree => entree.lien.hash === location.hash);
    if (voulue?.bas > ligne && !voulue.section.contains(choix.section)) choix = voulue;
    if (choix === actif) return;
    actif?.lien.removeAttribute('aria-current');
    actif = choix;
    actif?.lien.setAttribute('aria-current', 'location');
    if (repere) repere.textContent = actif?.lien.dataset.court || actif?.lien.textContent || '';
  }
  function mesure() {
    seuil = Math.max(innerHeight / 4, parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 1;
    for (const entree of sections) {
      const { top, bottom } = entree.section.getBoundingClientRect();
      entree.haut = entree.section.getClientRects().length ? top + scrollY : Infinity;
      entree.bas = bottom + scrollY;
    }
    indique();
  }
  const veille = new ResizeObserver(mesure);
  veille.observe(document.body);
  sections.forEach(entree => veille.observe(entree.section));
  addEventListener('scroll', indique, { passive: true });
  addEventListener('resize', mesure);
  addEventListener('pageshow', mesure);
  addEventListener('hashchange', mesure);
  mesure();
}
globalThis.document?.querySelectorAll('[data-plan]').forEach(suisLePlan);
