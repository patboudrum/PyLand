# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
import ast
import re

from pyland_plugin import choisir, cliquer, deplacer, presque, simplifie

MOTS = {"Français": "Bonjour", "English": "Hello", "Español": "Hola"}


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


def chercher(f, sorte, nom, creation):
    """Le premier élément de cette sorte ; ``creation`` : comment le créer, pour le message."""
    trouves = [e for e in f.elements if e.sorte == sorte]
    assert trouves, f"Je ne trouve pas {nom} dans ta fenêtre : crée-le avec {creation}."
    places = [e for e in trouves if e.place]
    assert places, f"Tu as créé {nom}, mais sans le placer : il manque sa ligne grid."
    return places[0]


def constat(f):
    return "La fenêtre montre : " + ", ".join(f"« {t} »" for t in f.textes) + "."


def test_mode(code, fenetre):
    verifier_commandes(code)
    interrupteur = chercher(fenetre(), "case", "l'interrupteur", "ctk.CTkSwitch(fenetre, text=\"Mode sombre\", command=changer_mode)")
    assert not presque([interrupteur.texte], "Mode sombre"), presque([interrupteur.texte], "Mode sombre")
    assert simplifie(interrupteur.texte) == "mode sombre", f"L'interrupteur doit s'appeler « Mode sombre ». Pour l'instant, c'est « {interrupteur.texte} »."
    allume = fenetre([cliquer("Mode sombre")])
    assert allume.mode == "dark", "Quand on allume l'interrupteur, la fenêtre doit passer en sombre : dans sa fonction, appelle ctk.set_appearance_mode(\"dark\") si sombre.get() vaut 1, et donne cette fonction à l'interrupteur avec command=changer_mode."
    eteint = fenetre([cliquer("Mode sombre"), cliquer("Mode sombre")])
    assert eteint.mode == "light", "Quand on éteint l'interrupteur, la fenêtre doit revenir en clair : appelle ctk.set_appearance_mode(\"light\") dans le else."


def le_curseur(f):
    return chercher(f, "curseur", "le curseur", "ctk.CTkSlider(fenetre, from_=0, to=100, command=changer_volume)")


def test_curseur(fenetre):
    debut, fin = le_curseur(fenetre()).bornes
    assert (debut, fin) == (0, 100), f"Le curseur doit aller de 0 à 100 : from_=0 et to=100. Pour l'instant, il va de {debut:g} à {fin:g}."


def test_volume(code, fenetre):
    verifier_commandes(code)
    depart = fenetre()
    test_curseur(fenetre)
    for valeur in (70, 20):
        f = fenetre([deplacer(valeur)])
        assert f.textes != depart.textes, "Déplacer le curseur ne change rien dans la fenêtre : donne-lui une fonction avec command=changer_volume, et change le texte avec volume.configure(text=...)."
        lignes = [t for t in f.textes if "volume" in simplifie(t)]
        assert lignes, f"Le texte doit commencer par « Volume », par exemple « Volume : {valeur} ». {constat(f)}"
        assert len(lignes) == 1, "La fenêtre montre deux volumes : change le texte qui existe avec volume.configure(text=...), au lieu d'en créer un nouveau."
        nombres = re.findall(r"\d+(?:[.,]\d+)?", lignes[0])
        assert nombres != [f"{valeur}.0"], f"Enlève ce qui suit la virgule : affiche int(valeur). Ta fenêtre montre « {lignes[0]} »."
        assert nombres == [str(valeur)], f"Quand le curseur est sur {valeur}, le texte doit être « Volume : {valeur} ». Ta fenêtre montre « {lignes[0]} »."


def test_langue(code, fenetre):
    verifier_commandes(code)
    menu = chercher(fenetre(), "liste", "le menu", "ctk.CTkOptionMenu(fenetre, values=[...], command=changer_langue)")
    for langue in MOTS:
        assert not presque(menu.choix, langue), f"Une des langues du menu est mal écrite : il faut « {langue} »."
        assert simplifie(langue) in [simplifie(c) for c in menu.choix], f"Le menu doit proposer « {langue} » : ajoute-le dans values=[...]."
    for langue in ("English", "Español", "Français"):
        # On passe d'abord par une autre langue : revenir au français doit aussi changer le mot.
        f = fenetre([choisir("English" if langue == "Français" else "Français"), choisir(langue)])
        mot = MOTS[langue]
        assert not presque(f.textes, mot), presque(f.textes, mot)
        assert f.montre(mot), f"Quand on choisit « {langue} », la fenêtre doit montrer « {mot} ». {constat(f)}"
        autres = [m for m in MOTS.values() if m != mot and f.montre(m)]
        assert not autres, f"Quand on choisit « {langue} », la fenêtre montre encore « {autres[0] if autres else ''} » : change le texte qui existe avec salut.configure(text=...)."
