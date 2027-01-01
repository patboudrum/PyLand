import customtkinter as ctk

# 1. Écris ici les trois fonctions : changer_mode, changer_volume et changer_langue.


ctk.set_appearance_mode("light")

fenetre = ctk.CTk()
fenetre.title("Réglages")

# 2. Ajoute ici l'interrupteur Mode sombre, sur la ligne 0.


volume = ctk.CTkLabel(fenetre, text="Volume : 50")
volume.grid(row=1, column=0, padx=20, pady=10)

# 3. Ajoute ici le curseur du volume, sur la ligne 2.


salut = ctk.CTkLabel(fenetre, text="Bonjour")
salut.grid(row=3, column=0, padx=20, pady=10)

# 4. Ajoute ici le menu des langues, sur la ligne 4.


fenetre.mainloop()
