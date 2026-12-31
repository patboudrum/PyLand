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

Presque tous les programmes à menu ont la même forme : une boucle `while True`, et dedans, un `if` / `elif` / `else` qui trie les choix. Le dernier choix fait un `break`.

## Ce que fait chaque choix

- **1** : demande le nom, **puis** le téléphone, et range le contact. Si le nom existe déjà, le nouveau numéro remplace l'ancien.
- **2** : demande un nom. Si le contact existe, affiche son numéro ; sinon, affiche `Contact introuvable`.
- **3** : affiche tous les contacts, **un par ligne**, avec le nom et le numéro. S'il n'y en a aucun, affiche `Le carnet est vide`.
- **4** : affiche `Au revoir` et arrête le programme.
- **Autre chose** : affiche `Choix inconnu`, et le menu revient.

## Deux conseils

**Garde le téléphone et le choix en texte**, sans `int`. On ne calcule pas avec un numéro de téléphone, et `int("0612")` donnerait `612` : le zéro du début serait perdu. Le choix se compare donc à un texte : `if choix == "1":`.

**Avance un choix à la fois.** Commence par le menu et `4`, exécute, puis ajoute `1`, exécute encore, et ainsi de suite. Si ton programme devient long, tu peux mettre chaque action dans une fonction qui reçoit le carnet, par exemple `def ajouter(contacts):`.

Les contacts disparaissent quand le programme s'arrête. C'est normal : ils ne sont que dans la mémoire de l'ordinateur. Tu apprendras bientôt à les garder.

## À toi de jouer

Écris le carnet d'adresses. Le programme de départ contient déjà le dictionnaire et une fonction qui affiche le menu. PyLand utilisera ton carnet comme le ferait une personne, en répondant aux questions dans l'ordre décrit plus haut.
