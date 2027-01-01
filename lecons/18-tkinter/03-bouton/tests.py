# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
import ast

from pyland_plugin import cliquer, presque, simplifie


def verifier_commandes(code):
    """`command=f()` ne provoque aucune erreur : la fonction est lancée tout de suite, et le bouton ne fait rien."""
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        return  # la fenêtre ne s'ouvre pas : `fenetre` donne déjà un message
    for noeud in ast.walk(arbre):
        if isinstance(noeud, ast.keyword) and noeud.arg == "command" and isinstance(noeud.value, ast.Call):
            nom = ast.unparse(noeud.value.func)
            assert False, f"Enlève les parenthèses après command={nom} : avec elles, la fonction est lancée tout de suite, et non au moment du clic."


def verifier_lampe(f, attendu, quand):
    etats = [simplifie(e.texte) for e in f.trouver("etiquette") if "lampe" in simplifie(e.texte)]
    textes = ", ".join(f"« {t} »" for t in f.textes)
    assert len(set(etats)) < 2, "La fenêtre contient deux textes sur la lampe. Ne crée pas un nouveau Label à chaque clic : change celui qui existe avec lampe.config(text=...)."
    assert not presque(f.textes, attendu), presque(f.textes, attendu)
    assert etats == [simplifie(attendu)], f"{quand}, la fenêtre doit montrer « {attendu} ». Elle montre : {textes}."


def test_depart(fenetre):
    f = fenetre()
    verifier_lampe(f, "La lampe est éteinte", "Au départ")
    for texte in ("Allumer", "Éteindre"):
        trouves = [e for e in f.elements if e.sorte == "bouton" and simplifie(e.texte) == simplifie(texte)]
        assert trouves or not presque(f.textes, texte), presque(f.textes, texte)
        assert trouves, f"Je ne trouve pas le bouton « {texte} » : crée-le avec tk.Button(fenetre, text=\"{texte}\", command=...)."
        assert any(e.place for e in trouves), f"Le bouton « {texte} » est créé, mais pas placé : il manque sa ligne grid."


def apres(fenetre, *boutons):
    return fenetre([cliquer(bouton) for bouton in boutons])


def test_allumer(code, fenetre):
    verifier_commandes(code)
    f = apres(fenetre, "Allumer")
    assert f.textes != fenetre().textes, "Un clic sur Allumer ne change rien : donne une fonction au bouton avec command=allumer, et change le texte dans cette fonction."
    verifier_lampe(f, "La lampe est allumée", "Après un clic sur Allumer")


def test_eteindre(code, fenetre):
    verifier_commandes(code)
    allumee = apres(fenetre, "Allumer")
    f = apres(fenetre, "Allumer", "Éteindre")
    assert allumee.textes != fenetre().textes, "Commence par faire marcher le bouton Allumer : on ne peut éteindre qu'une lampe allumée."
    assert f.textes != allumee.textes, "Un clic sur Éteindre ne change rien : donne à ce bouton sa propre fonction avec command=eteindre."
    verifier_lampe(f, "La lampe est éteinte", "Après un clic sur Allumer, puis sur Éteindre")
    rallumee = apres(fenetre, "Allumer", "Éteindre", "Allumer")
    verifier_lampe(rallumee, "La lampe est allumée", "Quand on rallume la lampe")
