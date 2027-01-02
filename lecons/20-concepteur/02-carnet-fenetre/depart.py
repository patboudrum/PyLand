import sqlite3
import customtkinter as ctk

connexion = sqlite3.connect("carnet.db")

# Écris tes fonctions ici, au-dessus de la zone du concepteur.


# === Interface : début (zone gérée par le concepteur) ===
fenetre = ctk.CTk()
fenetre.title("Mon carnet")
# === Interface : fin ===

fenetre.mainloop()

connexion.close()
