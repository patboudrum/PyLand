import customtkinter as ctk


def allumer():
    lampe.configure(text="La lampe est allumée")


def eteindre():
    lampe.configure(text="La lampe est éteinte")


ctk.set_appearance_mode("dark")

fenetre = ctk.CTk()
fenetre.title("Lampe")

lampe = ctk.CTkLabel(fenetre, text="La lampe est éteinte")
lampe.grid(row=0, column=0, columnspan=2, padx=20, pady=20)

bouton_allumer = ctk.CTkButton(fenetre, text="Allumer", command=allumer)
bouton_allumer.grid(row=1, column=0, padx=10, pady=10)

bouton_eteindre = ctk.CTkButton(fenetre, text="Éteindre", command=eteindre)
bouton_eteindre.grid(row=1, column=1, padx=10, pady=10)

fenetre.mainloop()
