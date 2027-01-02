import sqlite3
import customtkinter as ctk

connexion = sqlite3.connect("carnet.db")

# Écris tes fonctions ici, au-dessus de la zone du concepteur.


# === Interface : début (zone gérée par le concepteur) ===
fenetre = ctk.CTk()
fenetre.title("Mon carnet")

champ_nom = ctk.CTkEntry(fenetre, placeholder_text="Nom", width=220)
champ_nom.grid(row=0, column=0, padx=10, pady=10)

champ_telephone = ctk.CTkEntry(fenetre, placeholder_text="Téléphone", width=220)
champ_telephone.grid(row=0, column=1, padx=10, pady=10)

boutons = ctk.CTkFrame(fenetre)
boutons.grid(row=1, column=0, columnspan=2, padx=10, pady=10)

bouton_ajouter = ctk.CTkButton(boutons, text="Ajouter")
bouton_ajouter.grid(row=0, column=0, padx=10, pady=10)

bouton_chercher = ctk.CTkButton(boutons, text="Chercher")
bouton_chercher.grid(row=0, column=1, padx=10, pady=10)

bouton_supprimer = ctk.CTkButton(boutons, text="Supprimer")
bouton_supprimer.grid(row=0, column=2, padx=10, pady=10)

message = ctk.CTkLabel(fenetre, text="")
message.grid(row=2, column=0, columnspan=2, padx=10, pady=10)

liste = ctk.CTkLabel(fenetre, text="")
liste.grid(row=3, column=0, columnspan=2, padx=10, pady=10)
# === Interface : fin ===

fenetre.mainloop()

connexion.close()
