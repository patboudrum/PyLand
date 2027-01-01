# Indice 1

Avance par petits pas. Commence par une fonction qui recopie dans `resultat` ce qui est écrit dans le champ. Quand cela marche, ajoute le calcul. Termine par l'erreur à prévoir.

# Indice 2

- Le champ : `champ = tk.Entry(fenetre)`, puis `champ.grid(...)` sur la ligne suivante.
- Dans la fonction, `float(champ.get())` donne le montant. Multiplie-le par `TAUX`.
- Mets ces lignes dans un bloc `try:`, et le message `Écris un nombre` dans `except ValueError:`.
- On affiche avec `resultat.config(text=...)`, et non avec `print`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import tkinter as tk

def calculer():
    try:
        annees = int(champ.get())
        reponse.config(text=f"{annees * 12} mois")
    except ValueError:
        reponse.config(text="Écris ton âge en chiffres")

fenetre = tk.Tk()
champ = tk.Entry(fenetre)
champ.grid(row=0, column=0)

bouton = tk.Button(fenetre, text="Calculer", command=calculer)
bouton.grid(row=1, column=0)

reponse = tk.Label(fenetre, text="")
reponse.grid(row=2, column=0)

fenetre.mainloop()
```
