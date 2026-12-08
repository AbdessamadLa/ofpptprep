# Préparation Examen OFPPT

Application web statique (Angular) pour la préparation à l'examen de promotion interne OFPPT.

## Fonctionnalités

- **Entraînement** : filtres par thématique / difficulté / type, correction immédiate, explication.
- **Examens** : simulation de 100 questions, chronomètre configurable, navigation libre, marquage pour révision, soumission automatique à expiration.
- **Notation officielle** : +1 bonne réponse, -1 mauvaise réponse, 0 sans réponse.
- **Résultats** : score, détail par thématique, revue complète des questions.
- **Historique local** : tentatives enregistrées dans le navigateur (LocalStorage).
- **Reprise d'examen** : l'examen en cours est restauré après actualisation.

## Prérequis

- Node.js (version LTS recommandée)
- npm

## Lancer en local

```bash
npm install
npm start
```

Puis ouvrir `http://localhost:4200`.

## Build de production

```bash
npm run build
```

Le build statique est généré dans `dist/ofppt-promo-exam/browser/`.

## Banque de questions

Les données sont chargées depuis :

- `public/data/themes.json` : liste des 12 thématiques (titres officiels).
- `public/data/questions.json` : banque de questions.

### Format attendu (`questions.json`)

Le fichier peut être un tableau JSON de questions, ou un objet contenant une propriété questions (format banque). Exemple (format simple) :

```json
[
  {
    "id": "Q0001",
    "themeIds": ["theme-1"],
    "difficulty": "easy",
    "type": "knowledge",
    "question": "Texte de la question",
    "options": {
      "A": "Proposition A",
      "B": "Proposition B",
      "C": "Proposition C",
      "D": "Proposition D",
      "E": "Aucune des réponses ci-dessus n'est correcte"
    },
    "correctAnswer": "B",
    "explanation": "Explication de la bonne réponse.",
    "source": "Référence / document source",
    "status": "validated"
  }
]
```

Règles :
- `id` unique et stable.
- `themeIds` : un ou plusieurs IDs parmi `theme-1` à `theme-12`.
- `difficulty` : `easy`, `medium`, `hard`.
- `type` : `knowledge`, `understanding`, `application`, `analysis`, `tricky`.
- `options` : exactement `A`, `B`, `C`, `D`, `E`.
- `correctAnswer` : une seule valeur parmi `A`..`E`.
- `status` : `draft`, `validated`, `rejected` (seules les questions `validated` sont utilisées).
- `explanation` et `source` obligatoires.

### Valider la banque

```bash
npm run validate:questions
```

Le script vérifie les IDs, doublons, champs manquants, options, thèmes, statut, etc.

### Ajouter les questions finales

1. Remplacer le contenu de `public/data/questions.json` par le tableau de questions validées.
2. Lancer `npm run validate:questions`.
3. Lancer `npm run build`.
4. Déployer le dossier `dist/ofppt-promo-exam/browser/`.

Aucune modification du moteur d'examen, du mode entraînement ou du calcul de score n'est nécessaire.

## Déploiement gratuit (statique)

### Cloudflare Pages
- Build command : `npm run build`
- Build output directory : `dist/ofppt-promo-exam/browser`
- Ajouter un fichier de redirection SPA si nécessaire (voir ci-dessous).

### Netlify
- Build command : `npm run build`
- Publish directory : `dist/ofppt-promo-exam/browser`
- Le fichier `public/_redirects` est inclus pour le routage SPA.

## Routage SPA

Un fichier `public/_redirects` est fourni pour Netlify/Cloudflare Pages :

```
/* /index.html 200
```

## Limites connues

- Les questions et réponses sont chargées côté client (JSON statique) : la clé de réponse est techniquement visible dans les fichiers du navigateur. Acceptable pour une version d'étude personnelle.
- L'historique est stocké dans le LocalStorage du navigateur : il est propre à un navigateur/appareil et peut être perdu si les données du navigateur sont effacées.
- La banque de questions initiale est vide (structure prête). Les questions finales doivent être ajoutées dans `public/data/questions.json`.
- Les examens nécessitent au minimum 100 questions validées uniques.
