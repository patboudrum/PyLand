# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
import ast
import re

from pyland_plugin import simplifie

PANIER = {"pain": 2, "lait": 1, "fromage": 6}


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:120]} »." if affiche else "Il n'affiche rien pour l'instant."


def lignes_affichees(run):
    sortie = run()
    if not sortie.ok and "to unpack" in sortie.erreurs:
        assert False, "La boucle reçoit seulement la clé, et ne peut pas la ranger dans deux variables : ajoute .items() après panier."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie, sortie.strip().splitlines()


def test_utilise_une_boucle(code):
    arbre = lire(code)
    assert any(isinstance(noeud, ast.For) for noeud in ast.walk(arbre)), "Parcours le panier avec une boucle : for article, prix in panier.items(): suivi d'une ligne décalée de 4 espaces."
    textes = [n.value for n in ast.walk(arbre) if isinstance(n, ast.Constant) and isinstance(n.value, str)]
    for article in PANIER:
        fois = sum(1 for texte in textes if article in texte)
        assert fois <= 1, f"N'écris pas « {article} » toi-même dans la suite : la boucle doit le prendre dans le dictionnaire."


def test_articles(run):
    sortie, lignes = lignes_affichees(run)
    attendu = [f"{article} {prix}" for article, prix in PANIER.items()]
    bruts = [ligne for ligne in lignes if ligne.strip().startswith("(")]
    assert not bruts, "Range la clé et la valeur dans deux variables : for article, prix in panier.items():, puis affiche-les avec une f-string."
    trouve = [simplifie(ligne) for ligne in lignes]
    seules = [ligne for ligne in trouve if ligne in PANIER]
    assert not seules, f"Affiche aussi le prix à côté de l'article : avec panier.items(), la boucle donne l'article et son prix. {constat(sortie)}"
    # Un mot de plus sur la ligne (« pain : 2 pièces ») ne gêne pas.
    debuts = [ligne for ligne in trouve if any(ligne.startswith(a) for a in attendu)]
    bon = len(debuts) == len(attendu) and all(re.match(re.escape(a) + r"\b", d) for a, d in zip(attendu, debuts))
    assert bon, f"Affiche une ligne par article, par exemple « pain : 2 », dans l'ordre du panier et une seule fois. {constat(sortie)}"


def test_total(code, run):
    arbre = lire(code)
    assert not any(isinstance(n, ast.Constant) and n.value == 9 for n in ast.walk(arbre)), "Calcule le total avec sum(panier.values()) : n'écris pas 9 à la main."
    sortie, lignes = lignes_affichees(run)
    nombres = re.findall(r"-?\d+", lignes[-1]) if lignes else []
    assert nombres and nombres[-1] == "9", f"La dernière ligne doit donner le total du panier, 9. {constat(sortie)}"
    totaux = [ligne for ligne in lignes if simplifie(ligne).startswith("total")]
    assert len(totaux) <= 1, "Le total s'affiche à chaque tour : place son print après la boucle, sans décalage."
