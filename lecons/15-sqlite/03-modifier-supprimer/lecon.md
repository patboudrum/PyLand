Une base n'est pas figée. Deux ordres SQL permettent de la faire évoluer :

```python
connexion.execute("UPDATE animaux SET age = ? WHERE nom = ?", [4, "Rex"])
connexion.execute("DELETE FROM animaux WHERE nom = ?", ["Mina"])
connexion.commit()
```

- `UPDATE ... SET` (« mettre à jour ») change une colonne dans les lignes choisies par `WHERE` ;
- `DELETE FROM` (« supprimer ») efface les lignes choisies par `WHERE`.

**Attention : n'oublie jamais `WHERE` !** Sans lui, `UPDATE` change **toutes** les lignes, et `DELETE` vide **toute** la table. Il n'y a pas de Ctrl+Z.

La nouvelle valeur peut être calculée à partir de l'ancienne. Pour que Rex vieillisse d'un an :

```python
connexion.execute("UPDATE animaux SET age = age + 1 WHERE nom = ?", ["Rex"])
```

Si aucune ligne ne correspond au `WHERE`, il ne se passe rien, et ce n'est pas une erreur.

Et comme pour `INSERT`, rien n'est enregistré tant que tu n'as pas écrit `commit()`.

## À toi de jouer

La base `stock.db` contient une table `stock`, avec les colonnes `nom` et `quantite`. Le programme de départ demande quel article vient d'être vendu. Complète-le :

1. enlève `1` à la quantité de cet article ;
2. supprime de la table les articles dont la quantité est tombée à `0` ;
3. enregistre les changements ;
4. affiche tout le stock, un article par ligne, avec sa quantité.

À force de vendre, le stock se vide. Pour le remplir de nouveau, clique sur **Recommencer** : la base revient à son état d'origine (copie ton code avant, ou retrouve-le avec Ctrl+Z).
