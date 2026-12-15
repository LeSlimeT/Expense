# ExpenseFlow

Application web pour suivre ses finances personnelles et les paiements de ses élèves en cours particuliers.

## Lancer le projet

Ouvrir `index.html` dans un navigateur récent (Chrome, Edge, Firefox ou Safari). Il n'y a rien à installer et aucun serveur à démarrer.

## Fonctionnalités

- **Tableau de bord** : solde, revenus, dépenses, nombre de transactions, paiements reçus et en attente, transactions récentes.
- **Transactions** : ajout, modification, suppression, recherche par description, filtres par type et par catégorie.
- **Élèves** : ajout, modification, suppression, enregistrement d'un paiement, historique des paiements.
- **Paiements** : pour le mois choisi, élèves classés en trois groupes (en attente, partiellement payés, payés).

## Paiement mensuel des élèves

- Le montant convenu est dû **chaque mois**, du mois de début des cours au mois de fin. Chaque mois commencé est dû en entier.
- Chaque paiement est rattaché à un mois. Un mois peut être payé en plusieurs fois, en retard, ou jusqu'à 3 mois à l'avance.
- Au début d'un nouveau mois, l'élève repasse automatiquement « En attente ». Les mois impayés s'additionnent dans le total en attente.
- Si le tarif change, on choisit de l'appliquer à partir du mois en cours ou à tous les mois.
- Quand un élève arrête, il faut remplir sa date de fin de cours : plus rien ne lui est demandé ensuite et ses paiements sont conservés.
- Un mois sans cours (vacances, par exemple) reste compté comme dû.
- Un trop-payé n'est pas reporté sur le mois suivant : pour payer deux mois, enregistrer deux paiements.

## Technologies

HTML5, CSS3, JavaScript natif et LocalStorage. Aucune bibliothèque.

## Organisation des fichiers

```text
ExpenseFlow/
├── index.html            Structure des quatre pages et des deux fenêtres
├── css/
│   └── style.css         Mise en forme, ordinateur et téléphone
├── js/
│   ├── storage.js        Lecture et écriture dans LocalStorage
│   ├── calculations.js   Totaux, reste à payer, statuts
│   ├── utils.js          Formatage, messages, vérification des champs
│   ├── transactions.js   Page Transactions
│   ├── students.js       Page Élèves
│   ├── payments.js       Page Paiements, ajout d'un paiement, historique
│   ├── dashboard.js      Tableau de bord
│   └── app.js            Navigation et démarrage
├── tests/
│   ├── tests.html        À ouvrir dans le navigateur pour tester les calculs
│   └── tests.js
└── README.md
```

## Sauvegarde avec LocalStorage

Les données sont enregistrées dans le navigateur, au format JSON, sous deux clés :

- `expenseflow_transactions` : les revenus et les dépenses ;
- `expenseflow_students` : les élèves, chacun avec ses tarifs et la liste de ses paiements.

Elles restent disponibles après la fermeture du navigateur, mais il faut savoir que :

- LocalStorage **ne synchronise pas** les données entre plusieurs appareils ou navigateurs ;
- **effacer les données du navigateur supprime aussi celles d'ExpenseFlow** ;
- en navigation privée, les données disparaissent à la fermeture ;
- déplacer le dossier du projet peut donner l'impression que l'application est vide, car le navigateur peut lier les données à l'adresse du fichier.

Si des données sont illisibles, l'application en garde une copie dans LocalStorage et repart d'une liste vide.

## Choix simples

- **Paiements d'élèves** : ils comptent automatiquement dans les revenus et dans le solde. Il ne faut donc pas les ressaisir comme transactions. Ils n'apparaissent pas dans la liste des transactions.
- **Suppression d'un élève** : elle supprime aussi ses paiements, donc le solde baisse. Un message le rappelle avant de confirmer.
- **Paiement trop élevé** : l'application avertit, puis laisse l'utilisateur décider.
- **Devise** : franc CFA par défaut. Pour en changer, modifier `CURRENCY` dans `js/utils.js`, par exemple `"EUR"`.
- **Catégories** : la liste se modifie dans `CATEGORIES`, au début de `js/transactions.js`.
