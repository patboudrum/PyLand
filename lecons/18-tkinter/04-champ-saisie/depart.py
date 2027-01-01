import tkinter as tk

TAUX = 1.25  # 1 euro vaut 1.25 dollar


# 1. Écris ici la fonction convertir.


fenetre = tk.Tk()
fenetre.title("Convertisseur")

question = tk.Label(fenetre, text="Montant en euros :")
question.grid(row=0, column=0)

# 2. Crée et place ici le champ de saisie et le bouton Convertir.


resultat = tk.Label(fenetre, text="")
resultat.grid(row=2, column=0, columnspan=2)

fenetre.mainloop()
