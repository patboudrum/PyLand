import customtkinter as ctk

fenetre = ctk.CTk()
fenetre.title("Messagerie")
fenetre.geometry("600x300")

# 1. Crée et place ici les deux cadres : menu et contenu.


# 2. Ces éléments sont dans la fenêtre : mets-les dans le bon cadre.
recus = ctk.CTkButton(fenetre, text="Reçus")
recus.grid(row=0, column=0, padx=10, pady=10)

envoyes = ctk.CTkButton(fenetre, text="Envoyés")
envoyes.grid(row=1, column=0, padx=10, pady=10)

corbeille = ctk.CTkButton(fenetre, text="Corbeille")
corbeille.grid(row=2, column=0, padx=10, pady=10)

message = ctk.CTkLabel(fenetre, text="Aucun message")
message.grid(row=0, column=1, padx=20, pady=20)

# 3. Choisis ici la colonne et la ligne qui grandissent.


fenetre.mainloop()
