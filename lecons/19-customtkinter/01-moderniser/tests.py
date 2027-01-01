# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
import ast

from pyland_plugin import cliquer, presque, simplifie


def verifier_commandes(code):
    """`command=f()` ne provoque aucune erreur : la fonction est lancée tout de suite, et l'élément ne fait rien."""
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        return  # la fenêtre ne s'ouvre pas : `fenetre` donne déjà un message
    for noeud in ast.walk(arbre):
        if isinstance(noeud, ast.keyword) and noeud.arg == "command" and isinstance(noeud.value, ast.Call):
            nom = ast.unparse(noeud.value.func)
            assert False, f"Enlève les parenthèses après command={nom} : avec elles, la fonction est lancée tout de suite, et non quand on se sert de la fenêtre."


CREATION = {"etiquette": "ctk.CTkLabel", "bouton": "ctk.CTkButton"}


def verifier_fenetre(f):
    assert f.classe == "CTk", "Ta fenêtre vient encore de Tkinter : importe customtkinter as ctk, puis crée-la avec ctk.CTk()."


def test_customtkinter(fenetre):
    f = fenetre()
    verifier_fenetre(f)
    for e in f.elements:
        conseil = CREATION.get(e.sorte, "l'élément de CustomTkinter")
        assert e.classe.startswith("CTk"), f"« {e.texte} » vient encore de Tkinter : crée-le avec {conseil}."
    for texte in ("Allumer", "Éteindre"):
        trouves = [e for e in f.trouver("bouton") if simplifie(e.texte) == simplifie(texte)]
        assert trouves or not presque(f.textes, texte), presque(f.textes, texte)
        assert trouves, f"Je ne trouve plus le bouton « {texte} » dans ta fenêtre."


def verifier_lampe(f, attendu, quand):
    etats = [simplifie(e.texte) for e in f.trouver("etiquette") if "lampe" in simplifie(e.texte)]
    textes = ", ".join(f"« {t} »" for t in f.textes)
    assert len(set(etats)) < 2, "La fenêtre contient deux textes sur la lampe. Change celui qui existe avec lampe.configure(text=...)."
    assert not presque(f.textes, attendu), presque(f.textes, attendu)
    assert etats == [simplifie(attendu)], f"{quand}, la fenêtre doit montrer « {attendu} ». Elle montre : {textes}."


def test_lampe(code, fenetre):
    verifier_commandes(code)
    verifier_lampe(fenetre(), "La lampe est éteinte", "Au départ")
    verifier_lampe(fenetre([cliquer("Allumer")]), "La lampe est allumée", "Après un clic sur Allumer")
    verifier_lampe(fenetre([cliquer("Allumer"), cliquer("Éteindre")]), "La lampe est éteinte", "Après un clic sur Allumer, puis sur Éteindre")


def test_sombre(code, fenetre):
    f = fenetre()
    verifier_fenetre(f)
    assert "set_appearance_mode" in code, "Choisis le mode sombre avec ctk.set_appearance_mode(\"dark\"), avant de créer la fenêtre."
    assert f.mode != "system", "Ta ligne set_appearance_mode n'a aucun effet : le mot doit être en anglais, \"dark\", et la ligne placée avant mainloop()."
    assert f.mode == "dark", "Ta fenêtre est en mode clair : pour le mode sombre, le mot est \"dark\"."
