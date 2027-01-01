# Indice 1

Avance du haut vers le bas, une ligne à la fois : d'abord l'`import`, puis la fenêtre, le texte, et enfin les boutons. N'oublie pas l'intérieur des deux fonctions.

# Indice 2

- Partout où tu lis `tk.`, écris `ctk.`, et ajoute `CTk` devant le nom de l'élément : `ctk.CTkLabel`, `ctk.CTkButton`.
- La fenêtre : `ctk.CTk()`.
- Dans les fonctions, `config` devient `configure`.
- Le mode sombre tient sur une ligne, à placer avant la création de la fenêtre.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import customtkinter as ctk

def ouvrir():
    porte.configure(text="La porte est ouverte")

ctk.set_appearance_mode("light")

fenetre = ctk.CTk()

porte = ctk.CTkLabel(fenetre, text="La porte est fermée")
porte.grid(row=0, column=0)

bouton = ctk.CTkButton(fenetre, text="Ouvrir", command=ouvrir)
bouton.grid(row=1, column=0)

fenetre.mainloop()
```
