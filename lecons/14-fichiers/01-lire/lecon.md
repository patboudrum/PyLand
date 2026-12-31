Une variable disparaît quand le programme s'arrête. Un **fichier**, lui, reste sur l'ordinateur. Un programme peut l'ouvrir et lire ce qu'il contient :

```python
with open("animaux.txt", encoding="utf-8") as fichier:
    for ligne in fichier:
        print(ligne.strip())
print("Terminé")
```

- `open("animaux.txt", ...)` ouvre le fichier. Python le cherche dans le dossier du programme.
- `encoding="utf-8"` indique comment les lettres sont enregistrées. Écris-le toujours : sans lui, les accents peuvent devenir illisibles.
- `as fichier` donne un nom au fichier ouvert.
- La boucle `for` donne les lignes du fichier, une par une.
- `with` referme le fichier tout seul à la fin du bloc décalé. Après, on ne peut plus le lire : tout ce qui a besoin du fichier doit donc être **dans** le bloc.

Pourquoi `strip()` ? Dans un fichier, chaque ligne se termine par un caractère invisible, `\n`, qui veut dire « à la ligne ». Comme `print` va aussi à la ligne, on verrait une ligne vide après chaque mot. `strip()` enlève ce `\n`.

Pour obtenir tout le contenu d'un coup, dans un seul texte, on écrit `fichier.read()`.

## À toi de jouer

PyLand a placé un fichier `courses.txt` dans le dossier de cette leçon. Clique sur **Ouvrir le dossier**, un peu plus bas, pour voir ce qu'il contient. Écris un programme qui :

1. ouvre `courses.txt` avec `with open(...)` ;
2. affiche chaque article, un par ligne, sans ligne vide entre eux ;
3. affiche à la fin le nombre d'articles, par exemple `Articles : 5`.

Ne recopie pas les articles dans ton programme : PyLand l'essaiera aussi avec une autre liste.
