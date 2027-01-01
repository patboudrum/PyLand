import tkinter as tk

fenetre = tk.Tk()
fenetre.title("Télécommande")

titre = tk.Label(fenetre, text="Télécommande")
bouton1 = tk.Button(fenetre, text="1")
bouton2 = tk.Button(fenetre, text="2")
bouton3 = tk.Button(fenetre, text="3")
bouton4 = tk.Button(fenetre, text="4")
bouton5 = tk.Button(fenetre, text="5")
bouton6 = tk.Button(fenetre, text="6")
marche = tk.Button(fenetre, text="Marche")

# Place ici chaque élément avec grid.


fenetre.mainloop()
