# Indice 1

Note sur une feuille le numéro de ligne et de colonne de chaque élément, en comptant à partir de 0. Le bouton `1` est sur la ligne 1, colonne 0 ; le bouton `6` est sur la ligne 2, colonne 2.

# Indice 2

- Il faut une ligne `grid` par élément, donc huit en tout : `bouton1.grid(row=..., column=...)`, et ainsi de suite.
- Le titre et `Marche` commencent dans la colonne 0 et occupent trois colonnes : ajoute `columnspan=3`.
- Pour que `Marche` s'étire, ajoute aussi `sticky="ew"`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import tkinter as tk

fenetre = tk.Tk()
question = tk.Label(fenetre, text="Tu viens ce soir ?")
oui = tk.Button(fenetre, text="Oui")
non = tk.Button(fenetre, text="Non")
plus_tard = tk.Button(fenetre, text="Je réponds plus tard")

question.grid(row=0, column=0, columnspan=2)
oui.grid(row=1, column=0)
non.grid(row=1, column=1)
plus_tard.grid(row=2, column=0, columnspan=2, sticky="ew")

fenetre.mainloop()
```
