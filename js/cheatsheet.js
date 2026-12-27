/* ========================================
   IT Cheatsheets - Logique commune des fiches
   ======================================== */

/**
 * Échappe les caractères HTML pour éviter les injections XSS
 */
function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Texte d'une fiche : un « <T> » ou un « <nom> » s'affiche au lieu d'être lu comme une balise.
 * Les entités déjà écrites dans les données (&lt;) restent valables.
 */
function texteSur(texte) {
    return String(texte).replace(/<(?=[a-zA-Z\/!?])/g, '&lt;');
}

/** Garde les mots entiers tant que la largeur le permet. */
function motsEntiers(texteEchappe) {
    return texteEchappe.replace(/\S+/g, '<span class="mot">$&</span>');
}

/** Forme de recherche : sans accents ni majuscules, apostrophe droite. */
function pourRecherche(texte) {
    return String(texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/œ/gi, 'oe').replace(/’/g, "'").toLowerCase();
}

/** Syntaxe : bloc de code, ou formule quand la page charge KaTeX. */
function blocSyntaxe(syntaxe) {
    const formule = typeof renderMathInElement !== 'undefined' && /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/.test(syntaxe);
    return formule
        ? `<div class="bloc-formule" tabindex="0">${escapeHtml(syntaxe)}</div>`
        : `<pre class="bloc-code"><code>${escapeHtml(syntaxe)}</code></pre>`;
}

// Entrée de la liste d'où la fenêtre a été ouverte : le focus y revient.
let entreeOuverte = null;

// Le geste « retour » du téléphone ferme la fenêtre (naviguer.js du socle). Ce script n'est pas un module : il le
// charge à part, et la fenêtre marche sans lui.
let quandOnFerme = () => () => {};
let finDeVeille = () => {};
import('../vendor/socle/naviguer.js').then(module => { quandOnFerme = module.quandOnFerme; }).catch(() => {});

/** Rend le reste de la page inactif tant que la fenêtre est ouverte. */
function pageInactive(inactive) {
    document.querySelectorAll('body > .aller, body > header, body > .entete, body > main, body > footer')
        .forEach(element => { element.inert = inactive; });
}

/**
 * Affiche les détails d'une commande dans la modale
 * @param {string} categoryId - ID de la catégorie
 * @param {number} cmdIndex - Index de la commande dans la catégorie
 */
function showDetails(categoryId, cmdIndex) {
    if (typeof cheatsheetData === 'undefined') {
        console.error('cheatsheetData non défini');
        return;
    }

    const category = cheatsheetData.find(c => c.id === categoryId);
    if (!category) return;

    const command = category.commands[cmdIndex];
    if (!command) return;

    const modal = document.getElementById('detailModal');
    const content = document.getElementById('modalContent');

    // Options/Paramètres
    let optionsHtml = '';
    if (command.details.options && command.details.options.length > 0) {
        optionsHtml = `
            <div class="bloc-fiche">
                <h4>
                    <i class="fas fa-sliders-h" aria-hidden="true"></i>${typeof titreOptions !== 'undefined' ? titreOptions : 'Options / Paramètres'}
                </h4>
                <div class="lx-creux encart">
                    <table class="w-full table-options">
                        <tbody>
                            ${command.details.options.map(opt => `
                                <tr>
                                    <td class="option-nom">${motsEntiers(escapeHtml(opt.flag))}</td>
                                    <td>${texteSur(opt.desc)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // Exemples
    let examplesHtml = '';
    if (command.details.examples && command.details.examples.length > 0) {
        examplesHtml = `
            <div class="bloc-fiche">
                <h4>
                    <i class="fas fa-code" aria-hidden="true"></i>Exemples pratiques
                </h4>
                <div class="exemples">
                    ${command.details.examples.map(ex => `
                        <div class="lx-creux encart">
                            <pre class="bloc-code"><code>${escapeHtml(ex.code)}</code></pre>
                            <span class="texte-fiche">${texteSur(ex.desc)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // Conseils
    let tipsHtml = '';
    if (command.details.tips && command.details.tips.length > 0) {
        tipsHtml = `
            <div class="bloc-fiche">
                <h4>
                    <i class="fas fa-lightbulb" aria-hidden="true"></i>Conseils
                </h4>
                <ul class="liste-avis">
                    ${command.details.tips.map(tip => `
                        <li class="texte-fiche">
                            <span>💡</span>
                            <span class="min-w-0 flex-1 defile">${texteSur(tip)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    // Avertissements
    let warningsHtml = '';
    if (command.details.warnings && command.details.warnings.length > 0) {
        warningsHtml = `
            <div class="lx-creux lx-creux--garde encart avis bloc-fiche">
                <h4>
                    <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>Attention
                </h4>
                <ul class="liste-avis">
                    ${command.details.warnings.map(warn => `
                        <li class="texte-fiche">
                            <span>⚠️</span>
                            <span class="min-w-0 flex-1 defile">${texteSur(warn)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    // Notes
    let notesHtml = '';
    if (command.details.notes && command.details.notes.length > 0) {
        notesHtml = `
            <div class="lx-creux encart avis bloc-fiche">
                <h4>
                    <i class="fas fa-info-circle" aria-hidden="true"></i>Note importante
                </h4>
                <ul class="liste-avis">
                    ${command.details.notes.map(note => `
                        <li class="texte-fiche">
                            <span>📝</span>
                            <span class="min-w-0 flex-1 defile">${texteSur(note)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    content.innerHTML = `
        <div class="fenetre-tete tete-fenetre">
            <h3 id="modalTitre">
                <i class="fas ${category.icon}" aria-hidden="true"></i>
                Détails de la commande
            </h3>
            <button type="button" onclick="closeModal()" class="lx-touche lx-touche--petite fenetre-fermer">Fermer</button>
        </div>

        <div class="corps-fiche">
            <!-- Commande principale -->
            <div class="lx-creux encart fiche-commande">
                <code id="modalCommande" class="titre-entree">${motsEntiers(escapeHtml(command.cmd))}</code>
                <p class="texte-fiche">${texteSur(command.desc)}</p>
            </div>

            <!-- Explication -->
            <div class="bloc-fiche">
                <h4>
                    <i class="fas fa-book-open" aria-hidden="true"></i>Explication
                </h4>
                <p class="texte-fiche defile">${texteSur(command.details.explanation)}</p>
            </div>

            <!-- Syntaxe -->
            <div class="bloc-fiche">
                <h4>
                    <i class="fas fa-terminal" aria-hidden="true"></i>Syntaxe
                </h4>
                <div class="lx-creux encart syntax-content">
                    ${blocSyntaxe(command.details.syntax)}
                </div>
            </div>

            ${optionsHtml}
            ${examplesHtml}
            ${notesHtml}
            ${tipsHtml}
            ${warningsHtml}

            <!-- Bouton copier -->
            <div class="bloc-copie">
                <button type="button" onclick="copyModalCommand(this)" data-cmd="${escapeHtml(command.cmd)}"
                        class="lx-touche lx-touche--pleine">
                    <i class="far fa-copy" aria-hidden="true"></i>Copier la commande
                </button>
            </div>
        </div>
    `;

    const fenetre = modal.firstElementChild;
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    fenetre.setAttribute('aria-labelledby', 'modalTitre modalCommande');

    entreeOuverte = document.querySelector(`[data-entree="${categoryId}:${cmdIndex}"]`);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    pageInactive(true);
    fenetre.scrollTop = 0;
    content.querySelector('.fenetre-fermer').focus();
    finDeVeille();
    finDeVeille = quandOnFerme(() => closeModal());
    // Un bloc qui dépasse se fait défiler au clavier
    content.querySelectorAll('pre').forEach(bloc => {
        if (bloc.scrollWidth > bloc.clientWidth) bloc.tabIndex = 0;
    });
}

/**
 * Ferme la modale
 */
function closeModal(event) {
    if (event && event.target !== event.currentTarget) return;
    const modal = document.getElementById('detailModal');
    if (modal.classList.contains('hidden')) return;
    finDeVeille();
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    pageInactive(false);
    if (entreeOuverte) entreeOuverte.focus({ preventScroll: true });
}

/**
 * Copie une commande dans le presse-papier, telle quelle
 */
function copyText(texte, apres) {
    const secours = () => { fallbackCopy(texte); apres(); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texte).then(apres).catch(secours);
    } else {
        secours();
    }
}

function copyToClipboard(texte, bouton) {
    copyText(texte, () => showCopyFeedback(bouton));
}

/**
 * Méthode de copie de secours
 */
function fallbackCopy(texte) {
    const actif = document.activeElement;
    const zone = document.createElement('textarea');
    zone.style.position = 'fixed';
    zone.style.left = '-9999px';
    zone.value = texte;
    // Dans la fenêtre quand elle est ouverte : le reste de la page est inactif
    const modal = document.getElementById('detailModal');
    (modal && !modal.classList.contains('hidden') ? modal : document.body).appendChild(zone);
    zone.select();
    document.execCommand('copy');
    zone.remove();
    if (actif) actif.focus({ preventScroll: true });
}

/** Annonce la copie aux lecteurs d'écran. */
function annonce(message) {
    let zone = document.getElementById('annonce');
    if (!zone) {
        zone = document.createElement('div');
        zone.id = 'annonce';
        zone.className = 'hors-ecran';
        zone.setAttribute('role', 'status');
        document.body.appendChild(zone);
    }
    // La fenêtre ouverte ne laisse lire que son contenu
    const modal = document.getElementById('detailModal');
    (modal && !modal.classList.contains('hidden') ? modal.firstElementChild : document.body).appendChild(zone);
    zone.textContent = '';
    setTimeout(() => { zone.textContent = message; }, 50);
}

/**
 * Affiche le retour visuel après copie
 */
function showCopyFeedback(bouton) {
    annonce('Commande copiée');
    bouton.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i>';
    setTimeout(() => {
        bouton.innerHTML = '<i class="far fa-copy" aria-hidden="true"></i>';
    }, 1000);
}

/**
 * Copie depuis le bouton de la fenêtre
 */
function copyModalCommand(bouton) {
    copyText(bouton.dataset.cmd, () => {
        annonce('Commande copiée');
        bouton.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i>Copié !';
        setTimeout(() => {
            bouton.innerHTML = '<i class="far fa-copy" aria-hidden="true"></i>Copier la commande';
        }, 1500);
    });
}

/**
 * Rendu des catégories de commandes
 * @param {string} filter - Terme de recherche optionnel
 */
function renderCategories(filter = '') {
    if (typeof cheatsheetData === 'undefined') {
        console.error('cheatsheetData non défini');
        return;
    }

    const grid = document.getElementById('categoriesGrid');
    grid.innerHTML = '';

    const cherche = pourRecherche(filter);
    let total = 0;

    cheatsheetData.forEach(category => {
        const categorieTrouvee = pourRecherche(category.title).includes(cherche);
        const filteredCommands = category.commands
            .map((c, idx) => ({ ...c, originalIndex: idx }))
            .filter(c =>
                categorieTrouvee ||
                pourRecherche(c.cmd).includes(cherche) ||
                pourRecherche(c.desc).includes(cherche)
            );

        if (filteredCommands.length > 0) {
            total += filteredCommands.length;
            const card = document.createElement('div');
            card.className = 'lx-carte command-card';

            let commandsHtml = filteredCommands.map(c => {
                const safeCmd = escapeHtml(c.cmd);
                return `
                <div class="command-row">
                    <button type="button" class="entree" data-entree="${category.id}:${c.originalIndex}" aria-haspopup="dialog"
                            onclick="showDetails('${category.id}', ${c.originalIndex})">
                        <code class="titre-entree">${motsEntiers(safeCmd)}</code>
                        <span class="desc-entree">${texteSur(c.desc)}</span>
                    </button>
                    <button type="button" onclick="copyToClipboard(this.getAttribute('data-cmd'), this)" data-cmd="${safeCmd}" class="lx-touche lx-touche--petite btn-44" title="Copier" aria-label="Copier : ${safeCmd}">
                        <i class="far fa-copy" aria-hidden="true"></i>
                    </button>
                </div>
            ` }).join('');

            card.innerHTML = `
                <div class="tete-categorie">
                    <h2>
                        <i class="fas ${category.icon}" aria-hidden="true"></i>
                        ${category.title}
                    </h2>
                </div>
                <div class="p-3">
                    ${commandsHtml}
                </div>
            `;
            grid.appendChild(card);
        }
    });

    if (typeof renderMathInElement !== 'undefined') {
        renderMathInElement(grid, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ],
            throwOnError: false
        });
    }

    // Message si aucun résultat
    if (!total) {
        grid.innerHTML = `
            <div class="lx-carte vide col-span-full">
                <i class="fas fa-search" aria-hidden="true"></i>
                <p>Aucune commande trouvée. Essayez un autre mot.</p>
                <button type="button" class="lx-touche">
                    <i class="fas fa-undo" aria-hidden="true"></i>Effacer la recherche
                </button>
            </div>
        `;
        grid.querySelector('button').onclick = () => {
            const champ = document.getElementById('searchInput');
            champ.value = '';
            champ.focus();
            renderCategories();
        };
    }
    document.getElementById('resultats-commandes').textContent = !cherche.trim() ? ''
        : total === 0 ? 'Aucune commande trouvée'
        : total === 1 ? '1 commande trouvée' : `${total} commandes trouvées`;
}

// Écouteur global pour fermer la modale avec Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.type = 'search';
        searchInput.setAttribute('aria-label', 'Rechercher une commande');
        searchInput.addEventListener('input', (e) => {
            renderCategories(e.target.value);
        });
    }
    document.getElementById('contenu').tabIndex = -1;
    const annonce = document.createElement('p');
    annonce.id = 'resultats-commandes';
    annonce.className = 'hors-ecran';
    annonce.setAttribute('role', 'status');
    document.getElementById('categoriesGrid').before(annonce);
    renderCategories();
});
