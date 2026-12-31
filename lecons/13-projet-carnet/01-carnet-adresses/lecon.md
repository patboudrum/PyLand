Tu sais maintenant ranger des informations, les retrouver et répéter des actions. Assez pour écrire un vrai petit logiciel : un **carnet d'adresses** !

Le programme affiche un menu, attend un choix, fait ce qu'on lui demande, puis **revient au menu**. Il ne s'arrête que lorsqu'on choisit `4` :

```text
1. Ajouter un contact
2. Chercher un contact
3. Afficher tous les contacts
4. Quitter
Ton choix ? 1
Nom ? Léa
Téléphone ? 06 12 34 56 78
```

Tu vas l'écrire en trois étapes, en gardant toujours ce qui marche déjà. Le programme de départ contient le dictionnaire et une fonction qui affiche le menu. PyLand utilisera ton carnet comme le ferait une personne : pose les questions dans l'ordre demandé.

Si ton programme devient long, tu peux mettre chaque action dans une fonction qui reçoit le carnet, par exemple `def ajouter(contacts):`.

Les contacts disparaissent quand le programme s'arrête. C'est normal : ils ne sont que dans la mémoire de l'ordinateur. Tu apprendras bientôt à les garder.
