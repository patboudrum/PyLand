import sqlite3
import customtkinter as ctk

connexion = sqlite3.connect("carnet.db")
connexion.execute("CREATE TABLE IF NOT EXISTS contacts (nom TEXT, telephone TEXT)")


def afficher_liste():
    phrase = "SELECT nom, telephone FROM contacts ORDER BY nom"
    texte = ""
    for nom, telephone in connexion.execute(phrase).fetchall():
        texte = texte + f"{nom} : {telephone}\n"
    if texte == "":
        texte = "Le carnet est vide"
    liste.configure(text=texte)


def telephone_de(nom):
    phrase = "SELECT telephone FROM contacts WHERE nom = ?"
    ligne = connexion.execute(phrase, [nom]).fetchone()
    if ligne is None:
        return None
    return ligne[0]


def ajouter():
    nom = champ_nom.get()
    telephone = champ_telephone.get()
    if nom == "":
        message.configure(text="Écris un nom")
    else:
        # On retire l'ancien numéro, s'il y en a un, avant de ranger le nouveau.
        connexion.execute("DELETE FROM contacts WHERE nom = ?", [nom])
        connexion.execute("INSERT INTO contacts VALUES (?, ?)", [nom, telephone])
        connexion.commit()
        message.configure(text="Contact ajouté")
        afficher_liste()


def chercher():
    nom = champ_nom.get()
    telephone = telephone_de(nom)
    if telephone is None:
        message.configure(text="Contact introuvable")
    else:
        message.configure(text=f"{nom} : {telephone}")


def supprimer():
    nom = champ_nom.get()
    if telephone_de(nom) is None:
        message.configure(text="Contact introuvable")
    else:
        connexion.execute("DELETE FROM contacts WHERE nom = ?", [nom])
        connexion.commit()
        message.configure(text="Contact supprimé")
        afficher_liste()


# === Interface : début (zone gérée par le concepteur) ===
fenetre = ctk.CTk()
fenetre.title("Mon carnet")

champ_nom = ctk.CTkEntry(fenetre, placeholder_text="Nom", width=220)
champ_nom.grid(row=0, column=0, padx=10, pady=10)

champ_telephone = ctk.CTkEntry(fenetre, placeholder_text="Téléphone", width=220)
champ_telephone.grid(row=0, column=1, padx=10, pady=10)

boutons = ctk.CTkFrame(fenetre)
boutons.grid(row=1, column=0, columnspan=2, padx=10, pady=10)

bouton_ajouter = ctk.CTkButton(boutons, text="Ajouter", command=ajouter)
bouton_ajouter.grid(row=0, column=0, padx=10, pady=10)

bouton_chercher = ctk.CTkButton(boutons, text="Chercher", command=chercher)
bouton_chercher.grid(row=0, column=1, padx=10, pady=10)

bouton_supprimer = ctk.CTkButton(boutons, text="Supprimer", command=supprimer)
bouton_supprimer.grid(row=0, column=2, padx=10, pady=10)

message = ctk.CTkLabel(fenetre, text="")
message.grid(row=2, column=0, columnspan=2, padx=10, pady=10)

liste = ctk.CTkLabel(fenetre, text="")
liste.grid(row=3, column=0, columnspan=2, padx=10, pady=10)
# === Interface : fin ===

afficher_liste()

fenetre.mainloop()

connexion.close()
