/* ========================================
   IT Cheatsheets - Logique commune des fiches (Dark Theme)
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

/** Coupe entre les mots : un mot trop long défile dans son cadre. */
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

/** Rend le reste de la page inactif tant que la fenêtre est ouverte. */
function pageInactive(inactive) {
    document.querySelectorAll('body > header, body > main, body > footer')
        .forEach(element => { element.inert = inactive; });
}

/**
 * Affiche les détails d'une commande dans la modale (Dark Theme)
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
            <div class="mb-6">
                <h4 class="font-semibold text-slate-200 mb-3 flex items-center">
                    <i class="fas fa-sliders-h mr-2 text-sky-400"></i>${typeof titreOptions !== 'undefined' ? titreOptions : 'Options / Paramètres'}
                </h4>
                <div class="bg-slate-800/50 rounded-lg overflow-hidden border border-white/5">
                    <table class="w-full table-options">
                        <tbody>
                            ${command.details.options.map(opt => `
                                <tr class="border-b border-white/5 last:border-0">
                                    <td class="p-3 font-mono text-sky-400 font-semibold option-nom">${motsEntiers(escapeHtml(opt.flag))}</td>
                                    <td class="p-3 text-slate-300">${texteSur(opt.desc)}</td>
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
            <div class="mb-6">
                <h4 class="font-semibold text-slate-200 mb-3 flex items-center">
                    <i class="fas fa-code mr-2 text-sky-400"></i>Exemples pratiques
                </h4>
                <div class="space-y-2">
                    ${command.details.examples.map(ex => `
                        <div class="bg-slate-950 rounded-lg p-3 border border-white/5">
                            <pre class="bloc-code text-emerald-400"><code>${escapeHtml(ex.code)}</code></pre>
                            <span class="texte-fiche text-slate-300">${texteSur(ex.desc)}</span>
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
            <div class="mb-4">
                <h4 class="font-semibold text-slate-200 mb-3 flex items-center">
                    <i class="fas fa-lightbulb mr-2 text-yellow-400"></i>Conseils
                </h4>
                <ul class="space-y-2">
                    ${command.details.tips.map(tip => `
                        <li class="flex items-start texte-fiche text-slate-300">
                            <span class="text-yellow-400 mr-2 mt-0.5">💡</span>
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
            <div class="mb-4 bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <h4 class="font-semibold text-red-400 mb-2 flex items-center">
                    <i class="fas fa-exclamation-triangle mr-2"></i>Attention
                </h4>
                <ul class="space-y-2">
                    ${command.details.warnings.map(warn => `
                        <li class="flex items-start texte-fiche text-red-300">
                            <span class="mr-2 mt-0.5">⚠️</span>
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
            <div class="mb-4 bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <h4 class="font-semibold text-blue-400 mb-2 flex items-center">
                    <i class="fas fa-info-circle mr-2"></i>Note importante
                </h4>
                <ul class="space-y-2">
                    ${command.details.notes.map(note => `
                        <li class="flex items-start texte-fiche text-blue-300">
                            <span class="mr-2 mt-0.5">📝</span>
                            <span class="min-w-0 flex-1 defile">${texteSur(note)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    content.innerHTML = `
        <div class="sticky top-0 z-10 bg-slate-800 border-b border-white/10 p-4 flex items-center justify-between">
            <h3 id="modalTitre" class="font-bold text-lg text-slate-100 flex items-center">
                <i class="fas ${category.icon} mr-2 text-sky-400" aria-hidden="true"></i>
                Détails de la commande
            </h3>
            <button type="button" onclick="closeModal()" class="btn-icon-dark btn-44 rounded-full" aria-label="Fermer">
                <i class="fas fa-times text-lg" aria-hidden="true"></i>
            </button>
        </div>

        <div class="corps-fiche">
            <!-- Commande principale -->
            <div class="bg-slate-950 rounded-lg p-4 mb-6 border border-white/10">
                <code id="modalCommande" class="titre-entree text-orange-400 text-lg font-mono">${motsEntiers(escapeHtml(command.cmd))}</code>
                <p class="texte-fiche text-slate-300 mt-2">${texteSur(command.desc)}</p>
            </div>

            <!-- Explication -->
            <div class="mb-6">
                <h4 class="font-semibold text-slate-200 mb-3 flex items-center">
                    <i class="fas fa-book-open mr-2 text-sky-400"></i>Explication
                </h4>
                <p class="texte-fiche text-slate-300 leading-relaxed defile">${texteSur(command.details.explanation)}</p>
            </div>

            <!-- Syntaxe -->
            <div class="mb-6">
                <h4 class="font-semibold text-slate-200 mb-3 flex items-center">
                    <i class="fas fa-terminal mr-2 text-sky-400"></i>Syntaxe
                </h4>
                <div class="bg-slate-800/50 rounded-lg p-3 border border-white/5 syntax-content text-slate-200">
                    ${blocSyntaxe(command.details.syntax)}
                </div>
            </div>

            ${optionsHtml}
            ${examplesHtml}
            ${notesHtml}
            ${tipsHtml}
            ${warningsHtml}

            <!-- Bouton copier -->
            <div class="mt-6 pt-4 border-t border-white/10">
                <button type="button" onclick="copyModalCommand(this)" data-cmd="${escapeHtml(command.cmd)}"
                        class="btn-primary-dark w-full py-3 flex items-center justify-center">
                    <i class="far fa-copy mr-2"></i>Copier la commande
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
    content.querySelector('button[aria-label="Fermer"]').focus();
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
    bouton.innerHTML = '<i class="fas fa-check text-emerald-400" aria-hidden="true"></i>';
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
        bouton.innerHTML = '<i class="fas fa-check mr-2" aria-hidden="true"></i>Copié !';
        setTimeout(() => {
            bouton.innerHTML = '<i class="far fa-copy mr-2" aria-hidden="true"></i>Copier la commande';
        }, 1500);
    });
}

/**
 * Rendu des catégories de commandes (Dark Theme)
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
            const card = document.createElement('div');
            card.className = `glass-card rounded-xl overflow-hidden ${category.color} command-card`;

            let commandsHtml = filteredCommands.map(c => {
                const safeCmd = escapeHtml(c.cmd);
                return `
                <div class="command-row group flex items-center gap-2 p-2 hover:bg-white/5 rounded-lg border-b border-white/5 last:border-0 transition-all">
                    <button type="button" class="entree" data-entree="${category.id}:${c.originalIndex}" aria-haspopup="dialog"
                            onclick="showDetails('${category.id}', ${c.originalIndex})">
                        <code class="titre-entree font-mono text-slate-200 bg-slate-800/50 p-1.5 rounded px-2 group-hover:text-sky-400 transition-colors border border-white/5">${motsEntiers(safeCmd)}</code>
                        <span class="desc-entree">${texteSur(c.desc)}</span>
                    </button>
                    <button type="button" onclick="copyToClipboard(this.getAttribute('data-cmd'), this)" data-cmd="${safeCmd}" class="btn-icon-dark btn-44" title="Copier" aria-label="Copier : ${safeCmd}">
                        <i class="far fa-copy" aria-hidden="true"></i>
                    </button>
                </div>
            ` }).join('');

            card.innerHTML = `
                <div class="p-4 bg-slate-800/50 border-b border-white/5 flex items-center justify-between">
                    <h2 class="font-semibold text-slate-200 flex items-center">
                        <i class="fas ${category.icon} w-6 text-center mr-2 text-sky-400" aria-hidden="true"></i>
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
    if (grid.children.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-12 text-slate-500 glass-card rounded-xl border border-dashed border-white/10">
                <i class="fas fa-search text-4xl mb-4 opacity-30"></i>
                <p>Aucune commande trouvée.</p>
                <button onclick="document.getElementById('searchInput').value=''; renderCategories();" class="btn-link-dark mt-4 text-sm">
                    <i class="fas fa-undo mr-1"></i>Réinitialiser
                </button>
            </div>
        `;
    }
}

// Écouteur global pour fermer la modale avec Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.setAttribute('aria-label', 'Rechercher une commande');
        searchInput.addEventListener('input', (e) => {
            renderCategories(e.target.value);
        });
    }
    renderCategories();
});
