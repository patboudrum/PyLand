# Indice 1

Ajoute d'abord les éléments à l'écran, et exécute pour voir s'ils sont bien placés. La fonction vient ensuite : commence par le prix de la taille, puis ajoute les suppléments un par un.

# Indice 2

- `Grande` ressemble beaucoup à `Petite` : même `variable=taille`, mais un autre `text`, une autre `value` et une autre colonne.
- Chaque supplément demande trois lignes : sa variable avec `tk.BooleanVar()`, sa case avec `tk.Checkbutton(...)`, et `grid`.
- Dans la fonction, un `if... else` sur `taille.get()` donne le prix de départ. Ensuite, un `if fromage.get():` ajoute 2, et un autre `if` s'occupe des olives.
- N'oublie pas `command=commander` dans le bouton.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import tkinter as tk

def calculer():
    if billet.get() == "adulte":
        total = 10
    else:
        total = 6
    if lunettes.get():
        total = total + 3
    message.config(text=f"Prix : {total} euros")

fenetre = tk.Tk()

billet = tk.StringVar(value="enfant")
enfant = tk.Radiobutton(fenetre, text="Enfant", variable=billet, value="enfant")
enfant.grid(row=0, column=0)
adulte = tk.Radiobutton(fenetre, text="Adulte", variable=billet, value="adulte")
adulte.grid(row=0, column=1)

lunettes = tk.BooleanVar()
case = tk.Checkbutton(fenetre, text="Lunettes 3D", variable=lunettes)
case.grid(row=1, column=0)

bouton = tk.Button(fenetre, text="Calculer", command=calculer)
bouton.grid(row=2, column=0)
message = tk.Label(fenetre, text="")
message.grid(row=3, column=0)

fenetre.mainloop()
```
