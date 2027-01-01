import customtkinter as ctk


def changer_mode():
    if sombre.get() == 1:
        ctk.set_appearance_mode("dark")
    else:
        ctk.set_appearance_mode("light")


def changer_volume(valeur):
    volume.configure(text=f"Volume : {int(valeur)}")


def changer_langue(choix):
    if choix == "English":
        salut.configure(text="Hello")
    elif choix == "Español":
        salut.configure(text="Hola")
    else:
        salut.configure(text="Bonjour")


ctk.set_appearance_mode("light")

fenetre = ctk.CTk()
fenetre.title("Réglages")

sombre = ctk.CTkSwitch(fenetre, text="Mode sombre", command=changer_mode)
sombre.grid(row=0, column=0, padx=20, pady=10)

volume = ctk.CTkLabel(fenetre, text="Volume : 50")
volume.grid(row=1, column=0, padx=20, pady=10)

curseur = ctk.CTkSlider(fenetre, from_=0, to=100, command=changer_volume)
curseur.grid(row=2, column=0, padx=20, pady=10)

salut = ctk.CTkLabel(fenetre, text="Bonjour")
salut.grid(row=3, column=0, padx=20, pady=10)

langues = ctk.CTkOptionMenu(fenetre, values=["Français", "English", "Español"], command=changer_langue)
langues.grid(row=4, column=0, padx=20, pady=10)

fenetre.mainloop()
