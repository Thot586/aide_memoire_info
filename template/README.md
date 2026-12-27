# 🎨 Dark Theme Template

Le template prend ses boutons, cartes et champs en relief du socle commun (copie dans `vendor/socle/`), en clair et en sombre selon l'appareil.

## ✨ Caractéristiques

- 🧱 **Relief** : registre luxe du socle (`lx-*`)
- 🌙 **Thème sombre** : suit l'appareil
- 📱 **Responsive** (mobile-first)
- ♿ **Accessible** (focus visible, contraste, mouvement réduit)

## 📁 Structure

```
template/
├── css/
│   └── styles.css      # Ce qui est propre aux pages
├── js/
│   └── app.js          # Utilitaires JS
├── vendor/socle/       # Copie du socle, à ne pas modifier à la main
├── index.html          # Page démo
└── README.md           # Documentation
```

## 🚀 Utilisation

### 1. Copier le dossier template

Copiez ce dossier `template/` dans votre nouveau projet.

### 2. Inclure les fichiers

```html
<!DOCTYPE html>
<html lang="fr">
<head>
    <!-- Font Awesome (optionnel) -->
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    
    <!-- Socle, dans cet ordre -->
    <link rel="stylesheet" href="vendor/socle/polices/polices.css">
    <link rel="stylesheet" href="vendor/socle/jetons.css">
    <link rel="stylesheet" href="vendor/socle/base.css">
    <link rel="stylesheet" href="vendor/socle/luxe.css">
    <link rel="stylesheet" href="vendor/socle/luxe-nuit.css">

    <!-- Styles du template, puis la barre fixe -->
    <link rel="stylesheet" href="css/styles.css">
    <link rel="stylesheet" href="vendor/socle/barre.css">
    <script type="module" src="vendor/socle/barre.js"></script>
</head>
<body class="luxe">
    <!-- Votre contenu -->
    
    <script src="js/app.js"></script>
</body>
</html>
```

## 🎯 Composants disponibles

### Cartes

```html
<div class="lx-carte">
    <h3>Titre</h3>
    <p>Contenu de la carte</p>
</div>
```

### Boutons

Un seul bouton plein par écran.

```html
<button class="lx-touche lx-touche--pleine">Primaire</button>
<button class="lx-touche">Secondaire</button>
<button class="lx-touche lx-touche--petite">Petit</button>
<button class="lx-touche lx-touche--petite btn-icon" aria-label="Aimer"><i class="fas fa-heart" aria-hidden="true"></i></button>
```

### Filtres

```html
<button class="lx-touche lx-touche--petite filter-btn" aria-pressed="true">Choisi</button>
<button class="lx-touche lx-touche--petite filter-btn" aria-pressed="false">Autre</button>
```

### Champs

```html
<div class="input-with-icon">
    <i class="fas fa-search icon" aria-hidden="true"></i>
    <input type="text" class="lx-champ input" placeholder="Rechercher...">
</div>
```

### Étiquettes

```html
<span class="lx-plaque">Actif</span>
```

### Barre de navigation

Elle reste en haut de l'écran. La page ouverte porte `aria-current="page"`.

```html
<a class="aller" href="#contenu">Aller au contenu</a>
<header class="lx-bande lx-bande--haut barre-fixe">
    <nav class="menu" aria-label="Menu principal">
        <a href="../index.html">Aide-mémoire</a>
        <a href="index.html" aria-current="page">Nom de la fiche</a>
    </nav>
</header>
```

### Haut de page

Sous la barre, il défile avec la page.

```html
<div class="lx-bande lx-bande--haut entete">
    <h1>Titre</h1>
</div>
```

## 🎨 Couleurs et polices

Elles viennent des jetons du socle (`vendor/socle/jetons.css`) : le socle se change dans son dépôt, puis se recopie avec `python3 outils/copie.py <dossier du template>`.

## 📝 License

Basé sur le design de IT Cheatsheets - Dr FENOHASINA Toto Jean Felicien
