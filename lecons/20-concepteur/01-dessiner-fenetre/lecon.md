Tu sais écrire une fenêtre ligne par ligne. Le **concepteur** te fait gagner du temps : tu places les éléments à la souris, et il écrit le code pour toi, avec les mêmes lignes que tu connais.

Il est déjà ouvert, avec une fenêtre vide. Les boutons au-dessus du code changent l'affichage :

- **Code** : seulement le programme ;
- **Dessin** : seulement la fenêtre, avec plus de place ;
- **Les deux** : la fenêtre et le programme ensemble.

Si tu manques de place, agrandis PyLand ou passe sur **Dessin**.

## Placer et régler

1. **Glisse** un élément de la liste de gauche vers une case de la fenêtre.
2. **Clique** sur un élément de la fenêtre : ses lignes s'allument dans le code, et ses réglages s'affichent à droite (nom, texte, couleurs, place).
3. Change un réglage, et regarde le code : il suit aussitôt.

Un geste de travers ? **Ctrl+Z** l'annule.

## La zone du concepteur

Dans le programme, le concepteur écrit entre ces deux lignes :

```text
# === Interface : début (zone gérée par le concepteur) ===
# === Interface : fin ===
```

Il relit cette zone pour dessiner la fenêtre : garde ces deux lignes, et n'ajoute pas ton propre code entre elles. **En dehors, tout est à toi**, et il n'y touche jamais. Les fonctions s'écrivent au-dessus, car Python doit les connaître avant de créer les boutons.

## Le dessin ne fait pas tout

Le concepteur dessine la fenêtre, mais c'est **ton code** qui la fait agir. Choisis un bouton, puis clique sur **Créer une fonction** dans ses réglages. PyLand écrit une petite fonction et la relie au bouton :

```python
def clic_bouton1():
    print("Clic sur bouton1")
```

À toi de remplacer le `print` par ce que le bouton doit faire. Par exemple, pour changer un texte nommé `score` :

```python
def clic_bouton1():
    score.configure(text="10 points")
```

`score` est le **nom dans le code** de cet élément, tout en haut de ses réglages. Choisis des noms clairs **avant** d'écrire ta fonction : ton code ne change pas tout seul si tu renommes un élément ensuite.

## À toi de jouer

Crée une fenêtre qui salue :

1. Place un champ de saisie, un bouton et un texte, chacun dans sa case.
2. Écris `Dire bonjour` sur le bouton.
3. Crée la fonction du bouton, puis complète-la : un clic affiche dans le texte `Bonjour Léa` si le champ contient `Léa`.

Exécute ton programme et essaie deux prénoms de suite.
