Pour écrire dans un fichier, on l'ouvre en indiquant un **mode**, juste après son nom :

```python
with open("scores.txt", "w", encoding="utf-8") as fichier:
    fichier.write("Léa : 12\n")
    fichier.write("Tom : 9\n")
```

- `"w"` (*write*, « écrire ») crée le fichier. **Attention : s'il existe déjà, tout son contenu est effacé !**
- `"a"` (*append*, « ajouter ») écrit **à la suite** de ce qui existe, sans rien effacer. Si le fichier n'existe pas, il est créé.
- Sans mode, le fichier est ouvert en lecture seule, comme dans la leçon précédente.

`write` ressemble à `print`, avec deux différences :

- il ne va pas à la ligne tout seul : c'est à toi d'ajouter `\n` à la fin ;
- il n'accepte que du texte : pour écrire un nombre, transforme-le avec `str(...)` ou une f-string.

```python
points = 15
with open("scores.txt", "a", encoding="utf-8") as fichier:
    fichier.write(f"Zoé : {points}\n")
```

Le texte est vraiment enregistré quand le fichier est refermé, à la fin du bloc `with`. Pour relire un fichier que tu viens d'écrire, ouvre-le donc une deuxième fois, **après** ce bloc.

## À toi de jouer

Écris un journal qui garde toutes tes phrases. À chaque exécution, le programme :

1. demande une phrase ;
2. l'ajoute à la fin de `journal.txt`, sur sa propre ligne ;
3. relit le fichier et affiche tout le journal.

Exécute ton programme plusieurs fois : les phrases d'avant doivent rester. Clique ensuite sur **Ouvrir le dossier** : ton fichier est là !
