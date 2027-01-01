# Indice 1

Fais d'abord fonctionner un seul bouton, `Allumer` : sa fonction, puis le bouton, puis un essai. Une fois que le texte change, le second se fait de la même façon.

# Indice 2

- Chaque fonction tient en deux lignes : `def allumer():`, puis, décalé, `lampe.config(text=...)`.
- Chaque bouton est créé avec `tk.Button(fenetre, text=..., command=...)`, puis placé avec `grid`.
- Après `command=`, écris le nom de la fonction **sans parenthèses**.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import tkinter as tk

def ouvrir():
    porte.config(text="La porte est ouverte", bg="green")

def fermer():
    porte.config(text="La porte est fermée", bg="red")

fenetre = tk.Tk()
porte = tk.Label(fenetre, text="La porte est fermée", bg="red")
porte.grid(row=0, column=0)

bouton_ouvrir = tk.Button(fenetre, text="Ouvrir", command=ouvrir)
bouton_ouvrir.grid(row=1, column=0)

bouton_fermer = tk.Button(fenetre, text="Fermer", command=fermer)
bouton_fermer.grid(row=2, column=0)

fenetre.mainloop()
```
