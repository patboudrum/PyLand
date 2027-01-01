Écrire dans un champ, c'est pratique pour un prénom. Mais pour choisir entre deux réponses, mieux vaut cliquer : on ne peut pas se tromper.

## Une case à cocher

Une case (`tk.Checkbutton`) est cochée ou non. Pour le savoir, on la relie à une **variable de Tkinter** :

```python
import tkinter as tk

def verifier():
    if sucre.get():
        message.config(text="Avec du sucre")
    else:
        message.config(text="Sans sucre")

fenetre = tk.Tk()

sucre = tk.BooleanVar()
case = tk.Checkbutton(fenetre, text="Sucre", variable=sucre)
case.grid(row=0, column=0)

bouton = tk.Button(fenetre, text="Valider", command=verifier)
bouton.grid(row=1, column=0)

message = tk.Label(fenetre, text="")
message.grid(row=2, column=0)

fenetre.mainloop()
```

- `tk.BooleanVar()` crée une petite boîte qui contient `True` ou `False`. Elle se crée **après** la fenêtre.
- `variable=sucre` relie la case à cette boîte : un clic change son contenu.
- `sucre.get()` lit le contenu : `True` si la case est cochée, `False` sinon.

Chaque case a sa propre variable.

## Un seul choix parmi plusieurs

Avec les boutons ronds (`tk.Radiobutton`), choisir une réponse annule l'autre. Ils partagent donc **la même variable**, et chacun a sa propre valeur (`value`) :

```python
boisson = tk.StringVar(value="the")

choix1 = tk.Radiobutton(fenetre, text="Thé", variable=boisson, value="the")
choix1.grid(row=3, column=0)

choix2 = tk.Radiobutton(fenetre, text="Café", variable=boisson, value="cafe")
choix2.grid(row=4, column=0)
```

`tk.StringVar` contient un texte. Ici, `boisson.get()` donne `"the"` ou `"cafe"`. La valeur donnée au départ, `"the"`, indique le choix déjà sélectionné.

## À toi de jouer

Le programme de départ est une commande de pizza. On peut seulement choisir `Petite`, et le bouton ne fait rien. Complète-le :

1. ajoute le choix `Grande`, relié à la même variable ;
2. ajoute deux cases à cocher, `Fromage` et `Olives` ;
3. écris la fonction du bouton `Commander` : elle affiche le prix, par exemple `Prix : 8 euros`.

Les prix :

- `Petite` : 8 euros ;
- `Grande` : 12 euros ;
- `Fromage` : 2 euros de plus ;
- `Olives` : 1 euro de plus.

Une grande pizza avec du fromage et des olives coûte donc `15 euros`.
