# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
import ast

from pyland_plugin import cliquer, ecrire, presque, simplifie

BOUTON = "Dire bonjour"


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


def verifier_elements(f):
    assert f.trouver("champ"), "Il manque un champ de saisie : glisse « Champ de saisie » dans une case de la fenêtre."
    boutons = f.trouver("bouton")
    assert boutons, "Il manque un bouton : glisse « Bouton » dans une case de la fenêtre."
    textes = [e.texte for e in boutons]
    assert not presque(textes, BOUTON), presque(textes, BOUTON)
    assert any(simplifie(t) == simplifie(BOUTON) for t in textes), f"Aucun bouton ne porte le texte « {BOUTON} » : clique sur ton bouton dans le dessin, puis change son réglage Texte."
    assert f.trouver("etiquette"), "Il manque un texte pour afficher le message : glisse « Texte » dans une case de la fenêtre."


def saluer(fenetre, *prenoms):
    actions = []
    for prenom in prenoms:
        actions += [ecrire(prenom), cliquer(BOUTON)]
    return fenetre(actions)


def constat(f):
    textes = [e.texte for e in f.trouver("etiquette")]
    return "Les textes de la fenêtre : " + ", ".join(f"« {t} »" for t in textes) + "."


def verifier_salut(f, prenom):
    attendu = f"Bonjour {prenom}"
    assert not (f.sortie.strip() and not f.montre(attendu)), "Ton bouton écrit dans la console. Dans sa fonction, remplace print par une ligne qui change le texte de la fenêtre : message.configure(text=...), avec le nom de ton texte."
    assert not presque(f.textes, attendu), presque(f.textes, attendu)
    assert f.montre(attendu), f"Quand on écrit {prenom} et qu'on clique sur « {BOUTON} », la fenêtre doit afficher « {attendu} ». {constat(f)}"


def test_elements(fenetre):
    verifier_elements(fenetre())


def test_bonjour(code, fenetre):
    verifier_commandes(code)
    depart = fenetre()
    verifier_elements(depart)
    f = saluer(fenetre, "Léa")
    textes = [[e.texte for e in g.trouver("etiquette")] for g in (depart, f)]
    assert textes[0] != textes[1] or f.sortie.strip(), "Un clic sur le bouton ne change rien dans la fenêtre : choisis le bouton dans le dessin, clique sur « Créer une fonction », puis complète cette fonction."
    verifier_salut(f, "Léa")
    verifier_salut(saluer(fenetre, "Karim"), "Karim")


def test_deux_prenoms(code, fenetre):
    verifier_commandes(code)
    verifier_elements(fenetre())
    f = saluer(fenetre, "Léa", "Karim")
    verifier_salut(f, "Karim")
    assert not f.montre("Bonjour Léa"), "L'ancien message est encore dans la fenêtre : change le même texte avec configure, au lieu d'en créer un nouveau."
