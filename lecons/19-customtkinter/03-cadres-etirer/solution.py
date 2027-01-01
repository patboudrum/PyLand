import customtkinter as ctk

fenetre = ctk.CTk()
fenetre.title("Messagerie")
fenetre.geometry("600x300")

menu = ctk.CTkFrame(fenetre)
menu.grid(row=0, column=0, padx=10, pady=10, sticky="nsew")

contenu = ctk.CTkFrame(fenetre)
contenu.grid(row=0, column=1, padx=10, pady=10, sticky="nsew")

recus = ctk.CTkButton(menu, text="Reçus")
recus.grid(row=0, column=0, padx=10, pady=10)

envoyes = ctk.CTkButton(menu, text="Envoyés")
envoyes.grid(row=1, column=0, padx=10, pady=10)

corbeille = ctk.CTkButton(menu, text="Corbeille")
corbeille.grid(row=2, column=0, padx=10, pady=10)

message = ctk.CTkLabel(contenu, text="Aucun message")
message.grid(row=0, column=0, padx=20, pady=20)

fenetre.grid_columnconfigure(1, weight=1)
fenetre.grid_rowconfigure(0, weight=1)

fenetre.mainloop()
