import customtkinter as ctk

ctk.set_appearance_mode("light")

fenetre = ctk.CTk()
fenetre.title("Carte de visite")

# 1. Le nom : police Arial, taille 28, en gras.
nom = ctk.CTkLabel(fenetre, text="Zoé Martin")
nom.grid(row=0, column=0, padx=60, pady=(20, 0))

# 2. Le métier : darkblue en mode clair, orange en mode sombre.
metier = ctk.CTkLabel(fenetre, text="Photographe")
metier.grid(row=1, column=0, padx=60, pady=5)

# 3. Le bouton : fond darkgreen, texte white, coins ronds, de 14.
contact = ctk.CTkButton(fenetre, text="Me contacter")
contact.grid(row=2, column=0, padx=60, pady=20)

fenetre.mainloop()
