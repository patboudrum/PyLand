import tkinter as tk

TAUX = 1.25  # 1 euro vaut 1.25 dollar


def convertir():
    try:
        euros = float(champ.get())
        resultat.config(text=f"{euros * TAUX} dollars")
    except ValueError:
        resultat.config(text="Écris un nombre")


fenetre = tk.Tk()
fenetre.title("Convertisseur")

question = tk.Label(fenetre, text="Montant en euros :")
question.grid(row=0, column=0)

champ = tk.Entry(fenetre)
champ.grid(row=0, column=1)

bouton = tk.Button(fenetre, text="Convertir", command=convertir)
bouton.grid(row=1, column=0, columnspan=2)

resultat = tk.Label(fenetre, text="")
resultat.grid(row=2, column=0, columnspan=2)

fenetre.mainloop()
