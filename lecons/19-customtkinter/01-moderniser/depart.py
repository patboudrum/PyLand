import tkinter as tk


def allumer():
    lampe.config(text="La lampe est allumée")


def eteindre():
    lampe.config(text="La lampe est éteinte")


fenetre = tk.Tk()
fenetre.title("Lampe")

lampe = tk.Label(fenetre, text="La lampe est éteinte")
lampe.grid(row=0, column=0, columnspan=2, padx=20, pady=20)

bouton_allumer = tk.Button(fenetre, text="Allumer", command=allumer)
bouton_allumer.grid(row=1, column=0, padx=10, pady=10)

bouton_eteindre = tk.Button(fenetre, text="Éteindre", command=eteindre)
bouton_eteindre.grid(row=1, column=1, padx=10, pady=10)

fenetre.mainloop()
