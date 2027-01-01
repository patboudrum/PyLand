import customtkinter as ctk

ctk.set_appearance_mode("light")

fenetre = ctk.CTk()
fenetre.title("Carte de visite")

nom = ctk.CTkLabel(fenetre, text="Zoé Martin", font=("Arial", 28, "bold"))
nom.grid(row=0, column=0, padx=60, pady=(20, 0))

metier = ctk.CTkLabel(fenetre, text="Photographe", text_color=("darkblue", "orange"))
metier.grid(row=1, column=0, padx=60, pady=5)

contact = ctk.CTkButton(
    fenetre,
    text="Me contacter",
    fg_color="darkgreen",
    hover_color="green",
    text_color="white",
    corner_radius=14,
)
contact.grid(row=2, column=0, padx=60, pady=20)

fenetre.mainloop()
