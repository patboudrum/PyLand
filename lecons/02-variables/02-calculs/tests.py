# `code` : le texte du programme de l'élève ; `output` : ce qu'il a affiché (fournis par PyLand).
import ast


def constantes(code):
    """Les nombres écrits « à la main » dans le programme."""
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        return set()
    return {
        noeud.value
        for noeud in ast.walk(arbre)
        if isinstance(noeud, ast.Constant)
        and isinstance(noeud.value, (int, float))
        and not isinstance(noeud.value, bool)
    }


def ligne(output, numero):
    lignes = output.strip().splitlines()
    return lignes[numero] if numero < len(lignes) else None


def noms_utilises(code):
    """Les noms de variables lus (et non créés) dans le programme."""
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        return set()
    return {
        noeud.id
        for noeud in ast.walk(arbre)
        if isinstance(noeud, ast.Name) and isinstance(noeud.ctx, ast.Load)
    }


def verifie(output, code, numero, attendu, noms, aide):
    trouve = ligne(output, numero)
    assert trouve is not None, f"Il manque une ligne : la ligne {numero + 1} de l'affichage n'existe pas encore. {aide}"
    assert trouve.strip() == str(attendu), f"La ligne {numero + 1} affiche « {trouve.strip()} » au lieu de « {attendu} ». {aide}"
    assert attendu not in constantes(code), f"Ne tape pas {attendu} à la main : calcule-le avec les variables."
    manquants = sorted(noms - noms_utilises(code))
    assert not manquants, f"Utilise les variables {' et '.join(manquants)} dans ton calcul, pas des nombres écrits à la main."


def test_total(output, code):
    verifie(output, code, 0, 24, {"prix", "quantite"}, "Le total, c'est prix * quantite.")


def test_partage(output, code):
    verifie(output, code, 1, 3, {"billes", "enfants"}, "Pour un nombre entier de billes, utilise // (et non /).")


def test_reste(output, code):
    verifie(output, code, 2, 2, {"billes", "enfants"}, "Le reste d'une division s'obtient avec %.")
