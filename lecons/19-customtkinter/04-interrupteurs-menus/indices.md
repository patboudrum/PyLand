# Indice 1

Ce sont trois petits exercices indépendants. Fais-en un seul à la fois : l'élément, sa fonction, puis un essai. Commence par l'interrupteur.

# Indice 2

- L'interrupteur : sa fonction n'a pas de paramètre. Elle regarde `sombre.get()`, puis appelle `ctk.set_appearance_mode(...)` avec `"dark"` ou `"light"`.
- Le curseur : `from_=0`, `to=100`, et une fonction avec un paramètre, `def changer_volume(valeur):`. Affiche `int(valeur)`.
- Le menu : `values=[...]` avec les trois langues, et une fonction avec un paramètre, `def changer_langue(choix):`. Compare `choix` avec `if`, `elif` et `else`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import customtkinter as ctk

def changer_age(valeur):
    age.configure(text=f"{int(valeur)} ans")

def changer_animal(choix):
    if choix == "Chat":
        cri.configure(text="Miaou")
    else:
        cri.configure(text="Ouaf")

fenetre = ctk.CTk()

age = ctk.CTkLabel(fenetre, text="10 ans")
age.grid(row=0, column=0)
curseur = ctk.CTkSlider(fenetre, from_=0, to=20, command=changer_age)
curseur.grid(row=1, column=0)

cri = ctk.CTkLabel(fenetre, text="Miaou")
cri.grid(row=2, column=0)
animaux = ctk.CTkOptionMenu(fenetre, values=["Chat", "Chien"], command=changer_animal)
animaux.grid(row=3, column=0)

fenetre.mainloop()
```
