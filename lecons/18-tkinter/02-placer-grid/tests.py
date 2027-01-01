# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
from pyland_plugin import simplifie


def chercher(f, texte):
    trouves = [e for e in f.elements if simplifie(e.texte) == simplifie(texte)]
    assert trouves, f"Je ne trouve plus « {texte} » : garde les éléments du programme de départ."
    places = [e for e in trouves if e.place]
    assert places, f"« {texte} » n'est pas encore placé dans la fenêtre : ajoute sa ligne grid."
    assert places[0].placement == "grid", f"« {texte} » n'est pas placé avec grid. Dans cette leçon, utilise grid pour tous les éléments."
    return places[0]


def debut(f):
    """Première ligne et première colonne utilisées : commencer à 1 au lieu de 0 donne la même fenêtre."""
    places = [e for e in f.elements if e.place and e.ligne is not None]
    return min(e.ligne for e in places), min(e.colonne for e in places)


def verifier_case(f, texte, ligne, colonne):
    element = chercher(f, texte)
    premiere_ligne, premiere_colonne = debut(f)
    trouve = (element.ligne - premiere_ligne, element.colonne - premiere_colonne)
    assert trouve == (ligne, colonne), f"« {texte} » doit être dans la case row={ligne}, column={colonne}. Il est dans la case row={element.ligne}, column={element.colonne}."
    return element


def test_titre(fenetre):
    titre = verifier_case(fenetre(), "Télécommande", 0, 0)
    assert titre.grille["columnspan"] == 3, "Le titre doit occuper les trois colonnes : ajoute columnspan=3 dans sa ligne grid."


def test_premiere_rangee(fenetre):
    for colonne, texte in enumerate(["1", "2", "3"]):
        verifier_case(fenetre(), texte, 1, colonne)


def test_deuxieme_rangee(fenetre):
    for colonne, texte in enumerate(["4", "5", "6"]):
        verifier_case(fenetre(), texte, 2, colonne)


def test_marche(fenetre):
    marche = verifier_case(fenetre(), "Marche", 3, 0)
    assert marche.grille["columnspan"] == 3, "Le bouton Marche doit occuper les trois colonnes : ajoute columnspan=3."
    assert {"e", "w"} <= set(marche.grille["sticky"]), "Le bouton Marche reste au milieu : étire-le jusqu'aux deux bords avec sticky=\"ew\"."
