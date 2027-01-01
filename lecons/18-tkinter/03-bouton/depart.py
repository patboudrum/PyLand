import tkinter as tk

# 1. Écris ici les deux fonctions : allumer et eteindre.


fenetre = tk.Tk()
fenetre.title("Lampe")

lampe = tk.Label(fenetre, text="La lampe est éteinte")
lampe.grid(row=0, column=0, columnspan=2, padx=20, pady=20)

# 2. Crée et place ici les deux boutons : Allumer et Éteindre.


fenetre.mainloop()
