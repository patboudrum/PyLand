Dans beaucoup de logiciels, la fenêtre est découpée en zones : un menu à gauche, le contenu à droite. Chaque zone est un **cadre**, `ctk.CTkFrame`.

```python
import customtkinter as ctk

fenetre = ctk.CTk()
fenetre.geometry("400x200")

outils = ctk.CTkFrame(fenetre)
outils.grid(row=0, column=0, padx=10, pady=10)

crayon = ctk.CTkButton(outils, text="Crayon")
crayon.grid(row=0, column=0, padx=10, pady=10)

gomme = ctk.CTkButton(outils, text="Gomme")
gomme.grid(row=1, column=0, padx=10, pady=10)

fenetre.mainloop()
```

- Le cadre se crée **dans la fenêtre**, et se place avec `grid` comme tout le reste.
- Les boutons se créent **dans le cadre** : `outils` remplace `fenetre` au début des parenthèses.
- Chaque cadre a sa propre grille : ses lignes et ses colonnes recommencent à 0.

## Une fenêtre qui s'étire

Agrandis cette fenêtre avec la souris : le cadre ne bouge pas, et l'espace reste vide. Il faut **deux choses** pour remplir la place.

D'abord, dire quelle colonne et quelle ligne grandissent, avec `weight` (le poids) :

```python
fenetre.grid_columnconfigure(0, weight=1)
fenetre.grid_rowconfigure(0, weight=1)
```

Le premier nombre est le numéro de la colonne ou de la ligne. Sans cette ligne, son poids vaut `0` : elle ne grandit pas.

Ensuite, coller le cadre aux bords de sa case avec `sticky`, que tu connais déjà :

```python
outils.grid(row=0, column=0, padx=10, pady=10, sticky="nsew")
```

`"nsew"` réunit les quatre côtés : le cadre remplit toute sa case. Avec `weight` sans `sticky`, la case grandit, mais le cadre garde sa taille.

## Choisir ce qui grandit

Dans une messagerie, le menu garde sa largeur, et les messages prennent le reste. On donne donc un poids à la colonne des messages **seulement**.

## À toi de jouer

Le programme de départ montre trois boutons et un message, posés directement dans la fenêtre. Range-les dans deux cadres :

```text
+-----------+--------------------------+
|  Reçus    |                          |
|  Envoyés  |  Aucun message           |
|  Corbeille|                          |
+-----------+--------------------------+
```

1. Crée un cadre `menu` dans la colonne 0, et mets-y les trois boutons, l'un sous l'autre.
2. Crée un cadre `contenu` dans la colonne 1, et mets-y le texte `Aucun message`.
3. Les deux cadres prennent toute la hauteur de la fenêtre.
4. Quand on élargit la fenêtre, seul le cadre `contenu` grandit.

Exécute ton programme, et étire la fenêtre avec la souris pour vérifier.
