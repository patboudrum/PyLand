import customtkinter as ctk


def saluer():
    message.configure(text=f"Bonjour {prenom.get()}")


# === Interface : début (zone gérée par le concepteur) ===
fenetre = ctk.CTk()
fenetre.title("Bonjour")

prenom = ctk.CTkEntry(fenetre, placeholder_text="Ton prénom")
prenom.grid(row=0, column=0, padx=10, pady=10)

bouton = ctk.CTkButton(fenetre, text="Dire bonjour", command=saluer)
bouton.grid(row=1, column=0, padx=10, pady=10)

message = ctk.CTkLabel(fenetre, text="")
message.grid(row=2, column=0, padx=10, pady=10)
# === Interface : fin ===

fenetre.mainloop()
