import tkinter as tk


def commander():
    if taille.get() == "grande":
        total = 12
    else:
        total = 8
    if fromage.get():
        total = total + 2
    if olives.get():
        total = total + 1
    prix.config(text=f"Prix : {total} euros")


fenetre = tk.Tk()
fenetre.title("Pizza")

taille = tk.StringVar(value="petite")
petite = tk.Radiobutton(fenetre, text="Petite", variable=taille, value="petite")
petite.grid(row=0, column=0)
grande = tk.Radiobutton(fenetre, text="Grande", variable=taille, value="grande")
grande.grid(row=0, column=1)

fromage = tk.BooleanVar()
case_fromage = tk.Checkbutton(fenetre, text="Fromage", variable=fromage)
case_fromage.grid(row=1, column=0)

olives = tk.BooleanVar()
case_olives = tk.Checkbutton(fenetre, text="Olives", variable=olives)
case_olives.grid(row=1, column=1)

bouton = tk.Button(fenetre, text="Commander", command=commander)
bouton.grid(row=2, column=0, columnspan=2)

prix = tk.Label(fenetre, text="")
prix.grid(row=3, column=0, columnspan=2)

fenetre.mainloop()
