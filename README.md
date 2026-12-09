# Préparation Examen OFPPT — Questionnaire Expert

Application web statique (Angular) pour la préparation au concours de promotion interne OFPPT (formateurs).

## Fonctionnalités

- Questionnaire interactif de **12 questions** (niveau expert), couvrant les 12 thématiques.
- Types supportés : choix unique, choix multiple, vrai/faux, associations, affirmations combinées (I, II, III, IV).
- **Aucune correction avant validation finale**.
- Après validation : correction détaillée, explication de chaque proposition, pièges/nuances, note **/12**, **/20** et **%**.
- Identification des lacunes/thèmes faibles + adaptation des prochains questionnaires (selon résultats précédents).
- Historique local (LocalStorage).

## Lancer en local

```bash
npm install
npm start
```
Ouvrir `http://localhost:4200/`.

## Build

```bash
npm run build
```
Sortie : `dist/ofppt-promo-exam/browser/`

## Banque de questions

Placer le fichier dans `public/data/questions.json` (ou `question-bank.json`).

Format (tableau JSON ou objet `{ "questions": [...] }`) :

```json
[
  {
    "id": "Q001",
    "themeIds": ["theme-01"],
    "difficulty": "expert",
    "type": "single",
    "question": "Texte de la question",
    "affirmations": [{"label":"I","text":"..."}, {"label":"II","text":"..."}],
    "options": [
      {"id":"A","text":"..."},
      {"id":"B","text":"..."},
      {"id":"C","text":"..."},
      {"id":"D","text":"..."}
    ],
    "correctAnswers": ["B"],
    "optionExplanations": {"A":"...","B":"...","C":"...","D":"..."},
    "explanation": "Justification globale.",
    "trap": "Piège / nuance à retenir.",
    "source": "Référence",
    "status": "validated"
  }
]
```

Notes :
- `type` : `single`, `multiple`, `truefalse`, `association`, `affirmations`.
- `correctAnswers` : tableau (1 ou plusieurs réponses).
- `affirmations` et `optionExplanations` et `trap` sont optionnels mais recommandés.
- Seules les questions `status: "validated"` sont utilisées.
- Les questions sont tirées aléatoirement (12), avec prise en compte des thèmes faibles des résultats précédents.

Validation :
```bash
npm run validate:questions
```

## Déploiement

- **Cloudflare Workers** : `wrangler.jsonc` inclus (SPA fallback). `npm run build` puis `npx wrangler deploy`.
- **Cloudflare Pages** : build `npm run build`, output `dist/ofppt-promo-exam/browser`.
- **Netlify** : `netlify.toml` inclus.

## Limites
- Pas de backend / pas d'authentification.
- Banque locale côté client (contenu visible dans le navigateur).
- Historique stocké en LocalStorage (propre au navigateur/appareil).
