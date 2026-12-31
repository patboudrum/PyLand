Les contacts vont dans le fichier `carnet.db`, dans une table `contacts` qui a deux colonnes de **texte** : `nom` et `telephone`. Garde ces noms exacts, car PyLand ira lire ta base. Dans une colonne `INTEGER`, `0612` deviendrait `612`.

Avant la boucle, crée cette table si elle n'existe pas encore. Puis ajoute deux choix :

- **1** : demande le nom, **puis** le téléphone, et range le contact. Si le nom existe déjà, le nouveau numéro remplace l'ancien.
- **3** : affiche tous les contacts, **un par ligne**, avec le nom et le numéro, **par ordre alphabétique**. S'il n'y en a aucun, affiche `Le carnet est vide`.

**Ferme et relance** : ajoute un contact, quitte, puis exécute de nouveau. Il doit toujours être là ! PyLand essaiera aussi un nom avec une apostrophe : pense aux `?`.
