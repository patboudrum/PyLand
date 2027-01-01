# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
import ast
import re

from pyland_plugin import cliquer, simplifie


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


def chercher(f, texte, sorte, creation):
    trouves = [e for e in f.elements if simplifie(e.texte) == simplifie(texte)]
    assert trouves, f"Je ne trouve pas « {texte} » dans ta fenêtre : crée-le avec {creation}."
    bons = [e for e in trouves if e.sorte == sorte]
    assert bons, f"« {texte} » n'est pas le bon élément : crée-le avec {creation}."
    assert any(e.place for e in bons), f"« {texte} » est créé, mais pas placé : il manque sa ligne grid."


def afficher_prix(fenetre, *clics):
    """Le prix affiché après ces clics, puis un clic sur Commander."""
    f = fenetre([cliquer(clic) for clic in clics] + [cliquer("Commander")])
    lignes = [e.texte for e in f.trouver("etiquette") if re.search(r"\d", e.texte)]
    textes = ", ".join(f"« {t} »" for t in lignes)
    assert lignes or not f.sortie.strip(), "Ton programme écrit dans la console. Montre le prix dans la fenêtre, avec prix.config(text=...) au lieu de print."
    assert lignes, "Un clic sur Commander n'affiche pas de prix : donne une fonction au bouton avec command=commander, et affiche le prix avec prix.config(text=...)."
    assert len(lignes) == 1, f"La fenêtre doit montrer un seul prix. Elle montre : {textes}."
    valeurs = re.findall(r"\d+(?:[.,]\d+)?", lignes[0])
    return float(valeurs[-1].replace(",", ".")), lignes[0]


def verifier_prix(fenetre, clics, attendu, commande):
    prix, texte = afficher_prix(fenetre, *clics)
    assert prix == attendu, f"{commande} coûte {attendu} euros. Ta fenêtre affiche « {texte} »."


def test_tailles(fenetre):
    f = fenetre()
    for texte in ("Petite", "Grande"):
        chercher(f, texte, "option", f"tk.Radiobutton(fenetre, text=\"{texte}\", variable=taille, value=...)")


def test_supplements(fenetre):
    f = fenetre()
    for texte in ("Fromage", "Olives"):
        chercher(f, texte, "case", f"tk.Checkbutton(fenetre, text=\"{texte}\", variable=...)")


def test_prix_taille(code, fenetre):
    verifier_commandes(code)
    verifier_prix(fenetre, [], 8, "Une petite pizza, choisie au départ,")
    grande, _ = afficher_prix(fenetre, "Grande")
    assert grande != 8, "Le prix reste à 8 euros quand on choisit Grande. Vérifie que Grande a variable=taille et sa propre value, puis compare taille.get() avec cette value."
    verifier_prix(fenetre, ["Grande"], 12, "Une grande pizza")
    verifier_prix(fenetre, ["Grande", "Petite"], 8, "Si on choisit Grande, puis Petite, la pizza")


def test_prix_supplements(code, fenetre):
    verifier_commandes(code)
    verifier_prix(fenetre, ["Fromage"], 10, "Une petite pizza avec du fromage")
    verifier_prix(fenetre, ["Olives"], 9, "Une petite pizza avec des olives")
    verifier_prix(fenetre, ["Grande", "Fromage", "Olives"], 15, "Une grande pizza avec du fromage et des olives")
    verifier_prix(fenetre, ["Fromage", "Fromage"], 8, "Si on coche Fromage, puis qu'on le décoche, la petite pizza")
