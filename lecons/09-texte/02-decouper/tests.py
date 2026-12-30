# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def outils(arbre):
    """Les noms écrits après un point : lower, strip, split..."""
    return {noeud.attr for noeud in ast.walk(arbre) if isinstance(noeud, ast.Attribute)}


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:120]} »." if affiche else "Il n'affiche rien pour l'instant."


def test_utilise_split_et_join(code):
    trouves = outils(lire(code))
    assert "split" in trouves, "Découpe la phrase en mots avec phrase.split()."
    assert "join" in trouves, 'Recolle les mots avec "-".join(mots).'


def decoupe(run, phrase):
    mots = phrase.split()
    sortie = run([phrase])
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {phrase} ». Exécute-le et lis le message."
    lignes = [ligne.strip() for ligne in sortie.strip().splitlines()]
    assert len(lignes) >= 3, f"Le programme doit afficher trois lignes : le nombre de mots, la première lettre, puis les mots séparés par des tirets. {constat(sortie)}"
    # La question d'input() est collée devant le premier affichage : on lit la fin des lignes.
    nombre, lettre, tirets = lignes[-3:]
    trouves = re.findall(r"\d+", nombre)
    assert trouves, f"La première ligne doit donner le nombre de mots. {constat(sortie)}"
    assert not (trouves[-1] == str(len(phrase)) and len(phrase) != len(mots)), f"Ton programme compte {len(phrase)} : ce sont les caractères de la phrase. Pour compter les mots, écris len(mots), avec la liste donnée par split()."
    assert trouves[-1] == str(len(mots)), f"« {phrase} » contient {len(mots)} mot{'s' if len(mots) > 1 else ''}, mais ton programme annonce {trouves[-1]}."
    assert not (lettre.endswith(mots[0]) and len(mots[0]) > 1), f"La deuxième ligne affiche le premier mot entier. Pour la première lettre, prends l'indice 0 de la phrase : phrase[0]."
    assert re.search(r"(?:^|\W)" + re.escape(phrase[0]) + r"\W*$", lettre), f"La deuxième ligne doit donner la première lettre, « {phrase[0]} » : les indices commencent à 0. {constat(sortie)}"
    attendu = "-".join(mots)
    assert tirets.endswith(attendu), f"La troisième ligne doit être « {attendu} ». {constat(sortie)}"


def test_le_chat_dort(run):
    decoupe(run, "Le chat dort")


def test_autres_phrases(run):
    decoupe(run, "Bonjour")
    decoupe(run, "Python est un drôle de serpent")
