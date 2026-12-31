Ton premier carnet d'adresses oubliait tout dès qu'on le fermait. Avec SQLite, tu peux maintenant écrire un carnet qui **se souvient**, comme un vrai logiciel.

Le menu ressemble à l'ancien, avec un choix de plus pour supprimer un contact :

```text
1. Ajouter un contact
2. Chercher un contact
3. Afficher tous les contacts
4. Supprimer un contact
5. Quitter
```

Tu vas l'écrire en quatre étapes. Le programme de départ ouvre la base et contient déjà le menu. PyLand utilisera ton carnet comme une personne : pose les questions dans l'ordre demandé.

**Un conseil : une fonction par action.** Chacune reçoit la `connexion`, comme dans « Une base et des fonctions ». La boucle du menu reste alors courte et facile à lire. Si tu préfères, tu peux écrire une classe `Carnet` : PyLand juge ce que fait ton programme, pas la façon de l'écrire.

Pour repartir d'un carnet vide pendant tes essais, arrête ton programme, clique sur **Ouvrir le dossier** et supprime `carnet.db`.
