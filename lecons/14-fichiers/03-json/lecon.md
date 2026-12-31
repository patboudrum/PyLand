Écrire des phrases, c'est facile. Mais comment enregistrer un **dictionnaire** ou une **liste** ? Le module `json` s'en charge : il les transforme en texte, et fait le chemin inverse.

Pour enregistrer, `json.dump` reçoit la valeur, **puis** le fichier ouvert en écriture :

```python
import json

scores = {"Léa": 12, "Tom": 9}
with open("scores.json", "w", encoding="utf-8") as fichier:
    json.dump(scores, fichier)
```

Pour retrouver le dictionnaire, `json.load` reçoit le fichier ouvert en lecture :

```python
with open("scores.json", encoding="utf-8") as fichier:
    scores = json.load(fichier)
print(scores["Léa"])
```

Ce programme affiche `12`. Ici, le mode `"w"` convient : on remplace l'ancien contenu par le dictionnaire **complet**.

## La première fois

Au tout premier lancement, le fichier n'existe pas encore : l'ouvrir provoque une `FileNotFoundError`. Tu sais prévoir une erreur :

```python
try:
    with open("scores.json", encoding="utf-8") as fichier:
        scores = json.load(fichier)
except FileNotFoundError:
    scores = {}
```

S'il n'y a pas de fichier, on part d'un dictionnaire vide. Tous les programmes qui se souviennent de quelque chose suivent ce plan : **charger** au début, travailler, **enregistrer** à la fin.

Si tu regardes le fichier, tu verras peut-être `L\u00e9a` au lieu de `Léa`. C'est normal : `json` écrit les accents avec un code, et `json.load` les remet en place.

## À toi de jouer

Le programme de départ ajoute un contact, mais il oublie tout quand il s'arrête. Complète-le :

1. au début, charge les contacts de `contacts.json`, ou pars d'un dictionnaire vide si le fichier n'existe pas ;
2. après l'ajout, enregistre tous les contacts dans `contacts.json`.

Exécute-le plusieurs fois avec des noms différents : le nombre de contacts doit augmenter.
