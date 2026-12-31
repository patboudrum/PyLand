Ton premier carnet d'adresses oubliait tout dès qu'on le fermait. Avec SQLite, tu peux maintenant écrire un carnet qui **se souvient**, comme un vrai logiciel.

Le menu ressemble à l'ancien, avec un choix de plus pour supprimer un contact :

```text
1. Ajouter un contact
2. Chercher un contact
3. Afficher tous les contacts
4. Supprimer un contact
5. Quitter
```

## La base

Les contacts sont rangés dans le fichier `carnet.db`, dans une table `contacts` qui a deux colonnes de texte : `nom` et `telephone`. Garde ces noms exacts : PyLand ira lire ta base.

Le téléphone est du **texte**, même s'il est fait de chiffres : dans une colonne `INTEGER`, `0612` deviendrait `612`.

## Ce que fait chaque choix

- **1** : demande le nom, **puis** le téléphone, et range le contact. Si le nom existe déjà, le nouveau numéro remplace l'ancien.
- **2** : demande un nom et affiche son numéro, ou `Contact introuvable`.
- **3** : affiche tous les contacts, **un par ligne**, avec le nom et le numéro, **par ordre alphabétique**. S'il n'y en a aucun, affiche `Le carnet est vide`.
- **4** : demande un nom, supprime ce contact et affiche `Contact supprimé`. S'il n'existe pas, affiche `Contact introuvable`.
- **5** : affiche `Au revoir` et arrête le programme.
- **Autre chose** : affiche `Choix inconnu`, et le menu revient.

## Trois conseils

**Une fonction par action.** Chacune reçoit la `connexion`, comme dans « Une base et des fonctions ». La boucle du menu reste alors courte et facile à lire. Si tu préfères, tu peux écrire une classe `Carnet` : PyLand juge ce que fait ton programme, pas la façon de l'écrire.

**Un choix à la fois.** Commence par le menu et `5`, puis `1` et `3`. Exécute après chaque ajout.

**Ferme et relance.** Ajoute un contact, quitte, puis exécute de nouveau : il doit toujours être là. Sinon, cherche le `commit()` oublié.

Pour repartir d'un carnet vide pendant tes essais, arrête ton programme, clique sur **Ouvrir le dossier** et supprime `carnet.db`.

## À toi de jouer

Écris le carnet d'adresses. Le programme de départ ouvre la base et contient déjà le menu. PyLand utilisera ton carnet comme une personne, le fermera, puis le relancera pour voir s'il se souvient. Il essaiera aussi un nom avec une apostrophe : pense aux `?`.

C'est le dernier projet du parcours. Quand il fonctionnera, tu auras écrit un vrai logiciel ! Pour inventer la suite, passe en mode **Créer** : une adresse e-mail, une date d'anniversaire, ou un tout autre programme à toi.
