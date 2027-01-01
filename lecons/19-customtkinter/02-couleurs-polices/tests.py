# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
from pyland_plugin import presque, simplifie

# Les couleurs sont comparées par leur code : "darkblue" et "#00008b" sont la même.
BLEU, ORANGE, VERT, BLANC = "#00008b", "#ffa500", "#006400", "#ffffff"


def chercher(fenetre, texte):
    f = fenetre()
    trouves = [e for e in f.elements if simplifie(e.texte) == simplifie(texte)]
    assert trouves or not presque(f.textes, texte), presque(f.textes, texte)
    assert trouves, f"Je ne trouve plus « {texte} » dans ta fenêtre : garde ce texte."
    places = [e for e in trouves if e.place]
    assert places, f"« {texte} » est créé, mais pas placé : il manque sa ligne grid."
    return places[0]


def des_deux_modes(couleur):
    """[en mode clair, en mode sombre], même si une seule couleur est donnée."""
    return list(couleur) if isinstance(couleur, list) else [couleur, couleur]


def test_nom(fenetre):
    police = chercher(fenetre, "Zoé Martin").police
    assert police and (police["taille"] == 28 or police["gras"]), "Le nom a encore sa police de départ : ajoute font=(\"Arial\", 28, \"bold\")."
    assert police["taille"] == 28, f"Le nom doit être en taille 28. Pour l'instant, il est en taille {police['taille']}."
    assert police["gras"], "Le nom n'est pas en gras : ajoute \"bold\" après la taille, dans les parenthèses de font."
    assert simplifie(police["famille"]) == "arial", f"La police demandée est \"Arial\". Pour l'instant, c'est \"{police['famille']}\"."


def test_metier(fenetre):
    metier = chercher(fenetre, "Photographe")
    couleurs, fonds = des_deux_modes(metier.couleur), des_deux_modes(metier.fond)
    assert not {BLEU, ORANGE} & set(fonds), "Tu as coloré le fond du métier : fg_color est le fond, et text_color est le texte."
    assert couleurs != [ORANGE, BLEU], "Les deux couleurs sont inversées : la première est celle du mode clair, la seconde celle du mode sombre."
    assert couleurs not in ([BLEU, BLEU], [ORANGE, ORANGE]), "Donne deux couleurs au métier, entre parenthèses : text_color=(\"darkblue\", \"orange\")."
    assert couleurs[0] == BLEU, "En mode clair, le métier doit être \"darkblue\" : c'est la première couleur de text_color."
    assert couleurs[1] == ORANGE, "En mode sombre, le métier doit être \"orange\" : c'est la seconde couleur de text_color."


def test_bouton(fenetre):
    bouton = chercher(fenetre, "Me contacter")
    fond, texte = des_deux_modes(bouton.fond), des_deux_modes(bouton.couleur)
    assert VERT not in texte, "Le vert foncé est la couleur du fond : fg_color est le fond, et text_color est le texte."
    assert fond == [VERT, VERT], "Le fond du bouton doit être \"darkgreen\" : ajoute fg_color=\"darkgreen\"."
    assert texte == [BLANC, BLANC], "Le texte du bouton doit être \"white\" : ajoute text_color=\"white\"."


# CustomTkinter ramène à 14 les valeurs plus grandes (la moitié de la hauteur du bouton).
def test_coins(fenetre):
    arrondi = chercher(fenetre, "Me contacter").arrondi
    assert arrondi == 14, f"Les coins du bouton doivent être ronds, de 14 : ajoute corner_radius=14. Pour l'instant, c'est {arrondi}."
