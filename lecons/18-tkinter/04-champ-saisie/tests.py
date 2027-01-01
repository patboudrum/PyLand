# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
import ast
import re

from pyland_plugin import cliquer, ecrire, presque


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


def nombres(f):
    """Les nombres lus dans la fenêtre (3,5 ou 3.5)."""
    return [float(n.replace(",", ".")) for t in f.textes for n in re.findall(r"\d+(?:[.,]\d+)?", t)]


def constat(f):
    return "La fenêtre montre : " + ", ".join(f"« {t} »" for t in f.textes) + "."


def convertir(fenetre, *montants):
    actions = []
    for montant in montants:
        actions += [ecrire(montant), cliquer("Convertir")]
    return fenetre(actions)


def test_elements(fenetre):
    f = fenetre()
    champs = [e for e in f.elements if e.sorte == "champ"]
    assert champs, "Je ne trouve pas de champ de saisie : crée-le avec champ = tk.Entry(fenetre)."
    assert any(e.place for e in champs), "Le champ de saisie est créé, mais pas placé : il manque champ.grid(...)."
    boutons = [e for e in f.elements if e.sorte == "bouton"]
    convertir_bouton = [e for e in boutons if e.texte.strip().casefold() == "convertir"]
    assert convertir_bouton or not presque(f.textes, "Convertir"), presque(f.textes, "Convertir")
    assert convertir_bouton, "Je ne trouve pas le bouton « Convertir » : crée-le avec tk.Button(fenetre, text=\"Convertir\", command=...)."
    assert any(e.place for e in convertir_bouton), "Le bouton « Convertir » est créé, mais pas placé : il manque sa ligne grid."


def verifier_resultat(f, montant, attendu):
    assert not (f.sortie.strip() and attendu not in nombres(f)), "Ton programme écrit dans la console. Montre le résultat dans la fenêtre, avec resultat.config(text=...) au lieu de print."
    assert attendu in nombres(f), f"Pour {montant} euros, la fenêtre doit afficher {attendu} dollars. {constat(f)}"


def test_conversion(code, fenetre):
    verifier_commandes(code)
    f = convertir(fenetre, "10")
    assert f.textes != fenetre().textes or f.sortie.strip(), "Un clic sur Convertir ne change rien dans la fenêtre : donne une fonction au bouton avec command=convertir, et affiche le résultat avec resultat.config(text=...)."
    verifier_resultat(f, 10, 12.5)
    assert f.montre("dollar"), f"Écris aussi la monnaie après le résultat : 12.5 dollars. {constat(f)}"
    verifier_resultat(convertir(fenetre, "1.2"), "1.2", 1.5)


def test_deux_conversions(code, fenetre):
    verifier_commandes(code)
    f = convertir(fenetre, "10", "4")
    assert f.textes != convertir(fenetre, "10").textes, "Le résultat ne change pas au deuxième clic : lis le champ avec champ.get() dans la fonction, et non avant mainloop()."
    verifier_resultat(f, 4, 5.0)
    assert 12.5 not in nombres(f), "L'ancien résultat est encore dans la fenêtre : change le même Label avec config, au lieu d'en créer un nouveau."


def test_pas_un_nombre(code, fenetre):
    verifier_commandes(code)
    for reponse in ("abc", ""):
        f = convertir(fenetre, reponse)
        quand = f"Quand on écrit « {reponse} »" if reponse else "Quand le champ est vide"
        assert not presque(f.textes, "Écris un nombre"), presque(f.textes, "Écris un nombre")
        assert f.montre("Écris un nombre"), f"{quand}, la fenêtre doit afficher « Écris un nombre ». {constat(f)}"
    f = convertir(fenetre, "abc", "10")
    assert not f.montre("Écris un nombre") and 12.5 in nombres(f), "Après une mauvaise réponse, un vrai nombre doit donner son résultat, et le message « Écris un nombre » doit disparaître."
