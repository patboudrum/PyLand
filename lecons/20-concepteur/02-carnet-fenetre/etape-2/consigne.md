Les contacts vont dans la table `contacts`, avec deux colonnes de **texte** : `nom` et `telephone`. Garde ces noms exacts, car PyLand ira lire ta base. Crée cette table si elle n'existe pas encore, juste après avoir ouvert la base.

Il te faut ensuite deux fonctions, au-dessus de la zone du concepteur.

**Afficher la liste.** Elle met tous les contacts dans le texte de la liste : **un par ligne**, avec le nom et le numéro, **par ordre alphabétique**. Sans contact, elle affiche `Le carnet est vide`. Appelle cette fonction **sous la zone**, juste avant `fenetre.mainloop()` : la liste est alors remplie dès l'ouverture.

**Ajouter.** Choisis le bouton `Ajouter`, puis **Créer une fonction**. Elle lit les deux champs et range le contact :

- si le nom existe déjà, le nouveau numéro remplace l'ancien ;
- elle affiche `Contact ajouté` dans le texte des messages, et met la liste à jour ;
- si le nom est vide, elle affiche `Écris un nom`, et n'ajoute rien.

Un bouton ne donne rien à sa fonction : elle n'a donc pas de paramètre, et utilise directement `connexion`, créée en haut du programme.

**Ferme et relance** : tes contacts doivent toujours être là ! PyLand essaiera aussi un nom avec une apostrophe : pense aux `?`.
