# `code` : le texte du programme de l'élève ; `run([...], fichiers={...})` : lance le programme dans
# un dossier neuf qui contient ces fichiers ; `sortie.fichiers` : ceux présents à la fin (fournis par
# PyLand).
import ast
import json
import re

LEA = ("Léa", "06 12 34 56 78")
TOM = ("Tom", "07 98 76 54 32")
ZOE = ("Zoé", "01 02 03 04 05")


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def ajouter(run, contact, fichiers=None):
    """Lance le programme pour ajouter un contact ; renvoie sa sortie et le contenu de contacts.json."""
    sortie = run(list(contact), fichiers=fichiers)
    if not sortie.ok:
        assert "FileNotFoundError" not in sortie.erreurs, "Au premier lancement, contacts.json n'existe pas : prévois-le avec try: et except FileNotFoundError:."
        assert "JSONDecodeError" not in sortie.erreurs, 'Le programme n\'arrive pas à relire contacts.json. Ne l\'ouvre pas en mode "w" avant de l\'avoir lu : ce mode efface tout.'
        assert "not writable" not in sortie.erreurs, 'Pour enregistrer, ouvre contacts.json avec le mode "w".'
        assert "not readable" not in sortie.erreurs, "Pour charger, ouvre contacts.json sans mode."
        assert "name 'json' is not defined" not in sortie.erreurs, "Python ne connaît pas json : garde import json tout en haut."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    noms = ", ".join(sortie.fichiers) or "aucun"
    assert "contacts.json" in sortie.fichiers, f"Le programme doit enregistrer dans « contacts.json ». Fichiers trouvés à la fin : {noms}."
    contenu = sortie.fichiers["contacts.json"]
    try:
        contacts = json.loads(contenu)
    except ValueError:
        contacts = None
    assert contacts is not None, f'contacts.json n\'est pas du JSON valable. Écris-le avec json.dump(contacts, fichier), dans un fichier ouvert avec le mode "w". Il contient : {contenu[:120] or "rien"}'
    assert isinstance(contacts, dict), "Enregistre le dictionnaire contacts en entier : json.dump(contacts, fichier)."
    return sortie, contacts


def test_premier_lancement(code, run):
    lire(code)
    for contact in (LEA, TOM):
        _, contacts = ajouter(run, contact)
        assert contacts == dict([contact]), f"Après avoir ajouté {contact[0]} ({contact[1]}) à un carnet vide, contacts.json doit contenir ce contact et rien d'autre. Il contient : {contacts}."


def test_garde_les_contacts(run):
    sortie, _ = ajouter(run, LEA)
    _, contacts = ajouter(run, TOM, sortie.fichiers)
    assert contacts != dict([TOM]), "Au deuxième lancement, le premier contact a disparu : charge contacts.json au début, avant l'ajout."
    assert contacts == dict([LEA, TOM]), f"Après deux lancements, contacts.json doit contenir Léa et Tom. Il contient : {contacts}."

    # Un fichier écrit avec de vrais accents (par une personne, ou un autre programme).
    depart = json.dumps(dict([LEA, ZOE]), ensure_ascii=False)
    _, contacts = ajouter(run, TOM, {"contacts.json": depart})
    assert not any("Ã" in nom for nom in contacts), 'Les accents sont mal lus : ajoute encoding="utf-8" dans chaque open(...).'
    assert contacts == dict([LEA, ZOE, TOM]), f"Le carnet contenait Léa et Zoé. Après l'ajout de Tom, il doit contenir les trois. Il contient : {contacts}."


def test_nombre(run):
    depart = json.dumps(dict([LEA, ZOE]))
    for fichiers, attendu in ((None, 1), ({"contacts.json": depart}, 3)):
        sortie, _ = ajouter(run, TOM, fichiers)
        nombres = re.findall(r"\d+", sortie)
        assert str(attendu) in nombres, f"Le carnet contient maintenant {attendu} contact{'s' if attendu > 1 else ''} : le programme doit afficher {attendu}. Il affiche : « {sortie.strip()[:160]} »."
