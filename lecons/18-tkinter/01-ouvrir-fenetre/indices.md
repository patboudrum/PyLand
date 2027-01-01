# Indice 1

Commence par une fenêtre vide : il suffit de trois lignes, l'`import`, `tk.Tk()` et `mainloop()`. Exécute, et quand elle s'ouvre, ajoute le reste **entre** la deuxième et la dernière.

# Indice 2

- Le titre et la taille se règlent sur la fenêtre : `fenetre.title(...)` et `fenetre.geometry(...)`. La taille est un texte de la forme `"largeurxhauteur"`.
- Chaque texte demande deux lignes : une pour le créer avec `tk.Label(fenetre, text=...)`, une pour le placer avec `.grid(...)`.
- Le premier texte va sur la ligne 0, le second sur la ligne 1.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import tkinter as tk

fenetre = tk.Tk()
fenetre.title("Cinéma")
fenetre.geometry("500x250")

film = tk.Label(fenetre, text="Ce soir : Totoro")
film.grid(row=0, column=0)

heure = tk.Label(fenetre, text="À 20 heures")
heure.grid(row=1, column=0)

fenetre.mainloop()
```
