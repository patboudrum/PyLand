# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
from pyland_plugin import presque, simplifie

BOUTONS = ("Reçus", "Envoyés", "Corbeille")


def chercher(f, texte):
    trouves = [e for e in f.elements if simplifie(e.texte) == simplifie(texte)]
    assert trouves or not presque([e.texte for e in f.elements], texte), presque([e.texte for e in f.elements], texte)
    assert trouves, f"Je ne trouve plus « {texte} » dans ta fenêtre : garde cet élément."
    return trouves[0]


def cadre_de(f, texte, nom):
    """Le cadre qui contient cet élément ; ``nom`` : celui que la consigne lui donne."""
    element = chercher(f, texte)
    cadre = element.parent
    assert cadre is not None and cadre.sorte == "cadre", f"« {texte} » est encore directement dans la fenêtre : mets {nom} au lieu de fenetre au début de ses parenthèses."
    assert cadre.place, f"Le cadre qui contient « {texte} » est créé, mais pas placé, et on ne voit rien de ce qu'il contient : il manque {nom}.grid(...)."
    assert element.place, f"« {texte} » est créé, mais pas placé : il manque sa ligne grid."
    return cadre


def les_cadres(f):
    menu = cadre_de(f, BOUTONS[0], "menu")
    contenu = cadre_de(f, "Aucun message", "contenu")
    assert menu is not contenu, "Les boutons et le message sont dans le même cadre : il en faut deux, menu et contenu."
    for cadre in (menu, contenu):
        assert cadre.parent is None, "Les deux cadres doivent être côte à côte dans la fenêtre, et non l'un dans l'autre : ctk.CTkFrame(fenetre)."
        assert cadre.placement == "grid", "Place les deux cadres avec grid : c'est lui qui sait partager la place."
    return menu, contenu


def test_menu(fenetre):
    f = fenetre()
    cadres = [cadre_de(f, texte, "menu") for texte in BOUTONS]
    assert all(cadre is cadres[0] for cadre in cadres), "Les trois boutons doivent être dans le même cadre, menu."
    boutons = [chercher(f, texte) for texte in BOUTONS]
    if all(bouton.placement == "grid" for bouton in boutons):
        lignes = [bouton.ligne for bouton in boutons]
        assert lignes[0] < lignes[1] < lignes[2], "Les boutons doivent être l'un sous l'autre, dans l'ordre Reçus, Envoyés, Corbeille : donne-leur des numéros de ligne (row) de plus en plus grands."
        assert len({bouton.colonne for bouton in boutons}) == 1, "Les trois boutons doivent être dans la même colonne du cadre."


def test_contenu(fenetre):
    menu, contenu = les_cadres(fenetre())
    assert contenu.ligne == menu.ligne, "Les deux cadres doivent être sur la même ligne (row) de la fenêtre."
    assert contenu.colonne != menu.colonne, "Les deux cadres sont dans la même case, l'un sur l'autre : place contenu dans la colonne 1."
    assert contenu.colonne > menu.colonne, "Le cadre contenu doit être à droite du menu : donne-lui un numéro de colonne plus grand."


def cotes(cadre):
    return set(cadre.grille.get("sticky", ""))


def test_hauteur(fenetre):
    f = fenetre()
    menu, contenu = les_cadres(f)
    assert menu.ligne in f.lignes_etirees, f"La ligne des cadres ne grandit pas : ajoute fenetre.grid_rowconfigure({menu.ligne}, weight=1)."
    for cadre, nom in ((menu, "menu"), (contenu, "contenu")):
        assert {"n", "s"} <= cotes(cadre), f"Le cadre {nom} ne remplit pas la hauteur de sa case : ajoute sticky=\"nsew\" dans {nom}.grid(...)."


def test_largeur(fenetre):
    f = fenetre()
    menu, contenu = les_cadres(f)
    colonnes = f.colonnes_etirees
    assert contenu.colonne in colonnes, f"La colonne du cadre contenu ne grandit pas : ajoute fenetre.grid_columnconfigure({contenu.colonne}, weight=1)."
    assert menu.colonne not in colonnes, f"La colonne du menu grandit aussi : enlève son weight, pour que seule la colonne {contenu.colonne} s'élargisse."
    assert {"e", "w"} <= cotes(contenu), "La colonne grandit, mais le cadre contenu ne la remplit pas : ajoute sticky=\"nsew\" dans contenu.grid(...)."
