Dans une fenêtre, on ne pose pas de question avec `input()` : il bloquerait tout. On utilise un **champ de saisie**, `tk.Entry`, où l'on écrit quand on veut.

```python
import tkinter as tk

def saluer():
    prenom = champ.get()
    message.config(text=f"Bonjour {prenom} !")

fenetre = tk.Tk()

champ = tk.Entry(fenetre)
champ.grid(row=0, column=0)

bouton = tk.Button(fenetre, text="Valider", command=saluer)
bouton.grid(row=0, column=1)

message = tk.Label(fenetre, text="")
message.grid(row=1, column=0, columnspan=2)

fenetre.mainloop()
```

- `champ.get()` donne ce qui est écrit dans le champ **à cet instant**.
- Il faut donc l'appeler **dans la fonction** du bouton. Tout en bas du programme, avant `mainloop()`, le champ serait encore vide.
- Le `Label` du message est vide au départ : il attend la réponse.

## Deux lignes, pas une

Crée l'élément sur une ligne et place-le sur une autre. Avec `champ = tk.Entry(fenetre).grid(row=0, column=0)`, le champ s'affiche bien, mais la variable `champ` ne contient **rien** (`None`) : `grid` ne renvoie pas l'élément. L'erreur n'arrive que plus tard, au premier `champ.get()`.

## Un nombre dans un champ

Comme `input()`, `get()` donne toujours du **texte**. Pour calculer, transforme-le avec `int(...)` ou `float(...)`. Et comme on peut écrire n'importe quoi dans un champ, prévois l'erreur :

```python
def doubler():
    try:
        nombre = float(champ.get())
        message.config(text=f"Le double est {nombre * 2}")
    except ValueError:
        message.config(text="Ce n'est pas un nombre")
```

Un champ vide provoque lui aussi une `ValueError`.

## À toi de jouer

Écris un convertisseur d'euros en dollars. Dans cet exercice, 1 euro vaut `1.25` dollar.

1. Ajoute un champ de saisie et un bouton `Convertir`.
2. Un clic sur le bouton affiche le résultat dans la fenêtre. Pour `10`, on lit `12.5 dollars`.
3. Si ce qui est écrit n'est pas un nombre, la fenêtre affiche `Écris un nombre`.

Essaie avec `10`, puis `abc`, puis un champ vide : le programme ne doit jamais faire d'erreur.
