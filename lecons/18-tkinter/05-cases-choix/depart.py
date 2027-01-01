import tkinter as tk

# 3. Écris ici la fonction commander, puis donne-la au bouton.


fenetre = tk.Tk()
fenetre.title("Pizza")

taille = tk.StringVar(value="petite")
petite = tk.Radiobutton(fenetre, text="Petite", variable=taille, value="petite")
petite.grid(row=0, column=0)

# 1. Ajoute ici le choix Grande.


# 2. Ajoute ici les cases Fromage et Olives, avec une variable pour chacune.


bouton = tk.Button(fenetre, text="Commander")
bouton.grid(row=2, column=0, columnspan=2)

prix = tk.Label(fenetre, text="")
prix.grid(row=3, column=0, columnspan=2)

fenetre.mainloop()
