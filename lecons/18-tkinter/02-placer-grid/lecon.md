Une fenêtre se remplit comme un tableau : des **lignes** (`row`) et des **colonnes** (`column`), toutes deux comptées à partir de 0. Avec `grid`, tu dis dans quelle case va chaque élément.

```python
import tkinter as tk

fenetre = tk.Tk()

nord = tk.Button(fenetre, text="Nord")
ouest = tk.Button(fenetre, text="Ouest")
est = tk.Button(fenetre, text="Est")

nord.grid(row=0, column=1)
ouest.grid(row=1, column=0)
est.grid(row=1, column=2)

fenetre.mainloop()
```

`tk.Button` crée un bouton, de la même façon qu'un `tk.Label`. Ici, `Nord` est en haut, au milieu ; `Ouest` et `Est` sont sur la ligne du dessous, de chaque côté. Pour l'instant, cliquer ne fait rien : ce sera la prochaine leçon.

La taille des cases se règle toute seule : chaque colonne prend la largeur de son élément le plus large.

## Laisser de l'espace

`padx` ajoute de l'espace à gauche et à droite, `pady` en haut et en bas :

```python
nord.grid(row=0, column=1, padx=10, pady=5)
```

## Occuper plusieurs colonnes

Avec `columnspan`, un élément s'étend sur plusieurs colonnes, à partir de la sienne. Il reste pourtant au centre de la place disponible. Pour l'**étirer**, on ajoute `sticky`, qui le colle aux bords de sa case :

```python
depart = tk.Button(fenetre, text="Départ")
depart.grid(row=2, column=0, columnspan=3, sticky="ew")
```

Les lettres de `sticky` sont celles des points cardinaux en anglais : `"n"` en haut, `"s"` en bas, `"e"` à droite et `"w"` à gauche. `"ew"` colle l'élément à droite **et** à gauche : il prend donc toute la largeur.

## Une seule façon de placer

Sur internet, tu verras aussi `pack()`. C'est une autre façon de placer. N'utilise pas les deux dans la même fenêtre : Python s'arrêterait sur une erreur. Dans PyLand, on garde `grid`.

## À toi de jouer

Le programme de départ crée tous les éléments d'une télécommande, mais aucun n'est placé. Exécute-le : la fenêtre est vide. Ajoute les lignes `grid` pour obtenir ceci :

```text
+-----------------+
|  Télécommande   |
|  1  |  2  |  3  |
|  4  |  5  |  6  |
|     Marche      |
+-----------------+
```

1. Le titre occupe les trois colonnes de la première ligne.
2. Les six boutons sont rangés trois par trois.
3. Le bouton `Marche` occupe les trois colonnes de la dernière ligne, et il est **étiré** sur toute la largeur.

Ajoute de l'espace avec `padx` et `pady` si tu veux : c'est plus joli.
