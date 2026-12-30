Un texte a ses propres outils, qu'on écrit après un point, comme `append` pour les listes :

- `mot.upper()` : tout en **majuscules** ;
- `mot.lower()` : tout en **minuscules** ;
- `mot.strip()` : sans les espaces **au début et à la fin** ;
- `mot.replace("a", "o")` : remplace chaque `a` par un `o`.

Attention, c'est l'inverse des listes : ces outils ne changent **pas** le texte de départ. Ils en fabriquent un **nouveau**, qu'il faut ranger dans une variable :

```python
ville = "  Lyon "
ville = ville.strip()
ville = ville.upper()
print(ville)
```

Ce programme affiche `LYON`. Si tu écrivais seulement `ville.strip()` sur sa ligne, le résultat serait perdu.

C'est très utile avec `input` : l'utilisateur peut taper `OUI`, `Oui` ou `oui`, avec une espace en trop. Une fois sa réponse nettoyée, une seule comparaison suffit :

```python
reponse = input("On joue ? ")
reponse = reponse.strip().lower()
if reponse == "oui":
    print("C'est parti !")
```

On peut enchaîner les outils : Python les applique de gauche à droite.

## À toi de jouer

Écris un programme qui demande un pseudo et le transforme en identifiant :

1. retire les espaces au début et à la fin ;
2. mets tout en minuscules ;
3. remplace chaque espace restante par `_` ;
4. affiche le résultat.

Si l'utilisateur tape `  Super Chat ` (avec des espaces autour), le programme doit afficher `super_chat`. Tu peux écrire quelque chose devant, mais la ligne doit **se terminer** par l'identifiant.
