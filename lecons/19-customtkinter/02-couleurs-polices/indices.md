# Indice 1

Chaque décoration est un réglage de plus à la création de l'élément, séparé des autres par une virgule. Commence par le nom, exécute, puis passe au métier.

# Indice 2

- Le nom : `font=(police, taille, "bold")`. Le nom de la police est entre guillemets, la taille est un nombre **sans** guillemets.
- Le métier : c'est le **texte** qui change de couleur, donc `text_color`. Donne deux couleurs entre parenthèses, celle du mode clair en premier.
- Le bouton : `fg_color` pour le fond, `text_color` pour le texte, et `corner_radius` pour les coins.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import customtkinter as ctk

fenetre = ctk.CTk()

titre = ctk.CTkLabel(fenetre, text="Concert", font=("Arial", 40, "bold"), text_color=("purple", "yellow"))
titre.grid(row=0, column=0)

bouton = ctk.CTkButton(fenetre, text="Réserver", fg_color="red", text_color="black", corner_radius=5)
bouton.grid(row=1, column=0)

fenetre.mainloop()
```
