# Indice 1

Fais les choses dans l'ordre : crée les deux cadres, puis déplace les éléments dedans. Quand tout est bien rangé, occupe-toi de ce qui grandit, et essaie avec la souris.

# Indice 2

- Un cadre : `menu = ctk.CTkFrame(fenetre)`, puis `menu.grid(...)` sur la ligne suivante.
- Pour mettre un bouton dans ce cadre, remplace `fenetre` par `menu` au début de ses parenthèses. Le message va dans `contenu`, où ses lignes et ses colonnes recommencent à 0.
- Les deux cadres sont sur la ligne 0 et ont besoin de `sticky="nsew"`.
- Il faut un poids pour la colonne de `contenu`, et un autre pour la ligne des cadres. Rien pour la colonne de `menu`.

# Indice 3

Un exemple proche, avec un bandeau en haut et une zone qui grandit en dessous :

```python
import customtkinter as ctk

fenetre = ctk.CTk()

bandeau = ctk.CTkFrame(fenetre)
bandeau.grid(row=0, column=0, sticky="nsew")
titre = ctk.CTkLabel(bandeau, text="Mes photos")
titre.grid(row=0, column=0)

photos = ctk.CTkFrame(fenetre)
photos.grid(row=1, column=0, sticky="nsew")
info = ctk.CTkLabel(photos, text="Aucune photo")
info.grid(row=0, column=0)

fenetre.grid_rowconfigure(1, weight=1)
fenetre.grid_columnconfigure(0, weight=1)

fenetre.mainloop()
```
