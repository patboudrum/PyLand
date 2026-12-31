# `code` : le texte du programme de l'élève ; `run([...], fichiers={...})` : lance le programme dans
# un dossier neuf qui contient ces fichiers ; `sortie.fichiers` : ceux présents à la fin (fournis par
# PyLand).
import ast

PHRASES = ["Il a plu", "Été à la mer", "Vive Python"]


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def ecrire(run, phrase, fichiers=None):
    """Lance le programme une fois ; renvoie sa sortie et les phrases du journal."""
    sortie = run([phrase], fichiers=fichiers)
    if not sortie.ok:
        assert "not writable" not in sortie.erreurs, 'Le fichier est ouvert en lecture : ajoute le mode "a" pour pouvoir y écrire.'
        assert "not readable" not in sortie.erreurs, "Le fichier est ouvert en écriture : pour le lire, ouvre-le une seconde fois, sans mode."
        assert "I/O operation on closed file" not in sortie.erreurs, "Le fichier est déjà refermé quand tu t'en sers : décale la ligne pour qu'elle soit dans le bloc with."
        assert "FileNotFoundError" not in sortie.erreurs, "La première fois, journal.txt n'existe pas encore : écris dedans (mode \"a\") avant de le lire."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    noms = ", ".join(sortie.fichiers) or "aucun"
    assert "journal.txt" in sortie.fichiers, f"Le programme doit écrire dans « journal.txt ». Fichiers trouvés à la fin : {noms}."
    contenu = sortie.fichiers["journal.txt"]
    assert "\ufffd" not in contenu and "Ã" not in contenu, 'Les accents sont mal enregistrés : ajoute encoding="utf-8" dans chaque open(...).'
    return sortie, [ligne.strip() for ligne in contenu.splitlines() if ligne.strip()]


def montre(lignes):
    return " / ".join(lignes) if lignes else "rien"


def test_enregistre(code, run):
    lire(code)
    for phrase in PHRASES[:2]:
        _, lignes = ecrire(run, phrase)
        assert lignes, "journal.txt est vide : écris la phrase avec fichier.write(...)."
        assert lignes == [phrase], f"Après la phrase « {phrase} », journal.txt doit contenir seulement cette phrase. Il contient : {montre(lignes)}."


def remplir(run):
    """Trois exécutions de suite, dans le même dossier."""
    fichiers = None
    for phrase in PHRASES:
        sortie, lignes = ecrire(run, phrase, fichiers)
        fichiers = sortie.fichiers
    return sortie, lignes


def test_garde_les_phrases(run):
    _, lignes = remplir(run)
    assert lignes != PHRASES[-1:], 'Les phrases d\'avant ont disparu : le mode "w" efface tout. Utilise "a" pour ajouter à la suite.'
    assert lignes != ["".join(PHRASES)], 'Les phrases sont collées les unes aux autres : ajoute "\\n" à la fin de chaque phrase.'
    assert lignes == PHRASES, f"Après trois exécutions, journal.txt doit contenir les trois phrases, une par ligne. Il contient : {montre(lignes)}."


def test_affiche_le_journal(run):
    sortie, _ = remplir(run)
    affiche = sortie.strip()
    for phrase in PHRASES:
        assert phrase in sortie, f"Le programme doit afficher tout le journal, dont « {phrase} ». Rouvre le fichier pour le lire, après le bloc qui écrit. Il affiche : « {affiche[:160]} »."
