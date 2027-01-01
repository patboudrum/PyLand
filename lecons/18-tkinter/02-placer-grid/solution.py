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

titre.grid(row=0, column=0, columnspan=3, pady=10)

bouton1.grid(row=1, column=0, padx=5, pady=5)
bouton2.grid(row=1, column=1, padx=5, pady=5)
bouton3.grid(row=1, column=2, padx=5, pady=5)

bouton4.grid(row=2, column=0, padx=5, pady=5)
bouton5.grid(row=2, column=1, padx=5, pady=5)
bouton6.grid(row=2, column=2, padx=5, pady=5)

marche.grid(row=3, column=0, columnspan=3, sticky="ew", padx=5, pady=5)

fenetre.mainloop()
