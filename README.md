# CV interactif — Antoine THIAMENY

Site CV en React + TypeScript + Vite, entièrement généré à partir d'un graphe RDF : **[`src/data/cv.ttl`](src/data/cv.ttl)**.
Modifier ce fichier met à jour toutes les vues, l'assistant de recherche **et le PDF**.

## Fonctionnalités

| Onglet | Contenu |
| --- | --- |
| **Accueil** | Présentation, chiffres clés, accès rapide à l'assistant |
| **CV → Classique** | Le CV en cartes (expériences, formation, projets, compétences) |
| **CV → Document** | Feuille A4 imprimable + **PDF généré dans le navigateur** depuis `cv.ttl` (5 couleurs au choix) |
| **CV → Chronologie** | Frise type Gantt + liste chronologique |
| **CV → Compétences** | Usage réel de chaque compétence + matrice projets × compétences |
| **CV → Graphe 2D / 3D** | Graphe de connaissances (vue sémantique ou triplets RDF bruts), filtres, recherche de nœud |
| **CV → Données RDF** | Explorateur de triplets (motif `?s ?p ?o`) et source Turtle |
| **Projets** | Filtres par domaine, compétence et mot-clé |
| **Assistant** | RAG côté client : découpage du CV, index BM25 français, synonymes FR/EN, tolérance aux fautes, réponse extractive citée |
| **Contact** | Formulaire (nom, prénom, e-mail, téléphone, message) envoyé par e-mail via [FormSubmit](https://formsubmit.co) — voir `src/lib/contact.ts` |

Recherche globale : **Ctrl + K**. Thème clair ou sombre (bouton soleil / lune ; par défaut, celui du système).

## Développement

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # génère dist/
npm run preview  # sert dist/
```

## Formulaire de contact

L'adresse qui reçoit les messages est lue dans la variable d'environnement `VITE_CONTACT_EMAIL` :

- **en local** : copier `.env.example` en `.env.local` et y mettre l'adresse (`.env.local` n'est jamais commité) ;
- **sur GitHub Pages** : créer le secret de dépôt `CONTACT_EMAIL` (*Settings → Secrets and variables → Actions → New repository secret*).

Au premier message, FormSubmit envoie un e-mail d'activation à cette adresse : cliquer sur le lien une fois.

## Mettre à jour le CV

Tout se trouve dans `src/data/cv.ttl` :

- ajouter un projet : une ressource `cv:p_xxx a schema:CreativeWork` + l'ajouter à `cv:hasProject` de `cv:me` ;
- relier un projet ou une expérience à une compétence : `cv:usesSkill cv:sk_xxx` ;
- `cv:order` fixe l'ordre d'affichage ; `cv:tasks ( ... )` la liste des puces d'une expérience.

## Déploiement sur GitHub Pages

Le workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) construit et publie le site à chaque `push` sur `main`.

1. Sur GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions** (une seule fois).
2. `git push` sur `main`.
3. Le site est publié sur `https://athiamen.github.io/myCV/`.

Le site utilise un routage par `#` et des chemins relatifs : il fonctionne sous n'importe quel sous-chemin, sans configuration.

## Structure

```
src/
  data/cv.ttl          source unique des données (RDF / Turtle)
  lib/cv.ts            parsing RDF (N3.js) → modèle typé
  lib/rag.ts           moteur de recherche / RAG
  lib/graph.ts         construction des graphes
  pdf/                 génération du PDF (@react-pdf/renderer)
  pages/, views/       pages et vues du CV
  components/          en-tête, palette de recherche, graphe…
```
