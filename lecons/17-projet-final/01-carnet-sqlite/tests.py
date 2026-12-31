# `code` : le texte du programme de l'élève ; `run([...], avant="...", fichiers={...})` : exécute
# d'abord les lignes de `avant`, puis le programme, en répondant à ses input() avec la liste donnée,
# dans un dossier neuf qui contient `fichiers` ; renvoie ce qu'il a affiché ; `sortie.dossier` : ce
# dossier (fournis par PyLand).
# Projet en étapes : ces tests décrivent le carnet terminé ; ceux d'une étape n'utilisent que les
# choix déjà écrits à ce moment-là.
import ast
import os
import re
import sqlite3

from pyland_plugin import simplifie

ZOE, OURS, ADAM = "Zoé", "L'Ours", "Adam"
NUMEROS = {ZOE: "0612345678", OURS: "07 98 76 54 32", ADAM: "01 44 55 66 77"}
NOUVEAU = "06 00 11 22 33"
VIDE, INTROUVABLE, SUPPRIME = "Le carnet est vide", "Contact introuvable", "Contact supprimé"
INCONNU, FIN = "Choix inconnu", "Au revoir"

# Remplace input() : après chaque réponse, un repère est affiché. On sait ainsi ce que le programme
# affiche entre une réponse et la suivante.
REPERES = """
import builtins
vrai_input = builtins.input

def input(question=""):
    print(question)
    reponse = vrai_input()
    print("@@PYLAND@@")
    return reponse

builtins.input = input
"""


def ajouter(*noms):
    return [reponse for nom in noms for reponse in ("1", nom, NUMEROS[nom])]


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def cite(reponses):
    return ", ".join(f"« {r} »" for r in reponses)


def explique(erreurs):
    """Les erreurs les plus probables, avec une piste précise."""
    assert "already exists" not in erreurs, "Au deuxième lancement, la table existe déjà et le programme s'arrête. Écris CREATE TABLE IF NOT EXISTS contacts (...)."
    assert "no such table" not in erreurs, "La table contacts n'existe pas : crée-la avant la boucle, avec CREATE TABLE IF NOT EXISTS contacts (nom TEXT, telephone TEXT)."
    assert not re.search(r'near "Ours|unrecognized token', erreurs), f"Avec le nom {OURS}, l'apostrophe casse ta phrase SQL. Mets un « ? » à la place de la valeur, et donne-la dans une liste : [nom]."
    assert "syntax error" not in erreurs, "Une phrase SQL contient une faute. Exécute ton programme, essaie chaque choix et lis le message."
    assert "Incorrect number of bindings" not in erreurs and "unsupported type" not in erreurs, "Il faut une valeur pour chaque « ? », dans une liste : [nom], même s'il n'y en a qu'une."
    assert "closed database" not in erreurs, "La base est fermée trop tôt : connexion.close() doit venir après la boucle, à la fin du programme."
    assert "'NoneType' object is not" not in erreurs, "Quand le contact n'existe pas, fetchone() donne None : vérifie if ligne is None: avant d'écrire ligne[0]."
    assert not re.search(r"^ValueError: invalid literal for int", erreurs, flags=re.MULTILINE), "Ton programme s'arrête sur une ValueError : garde le choix et le téléphone en texte, sans int(...)."


def utiliser(run, reponses, fichiers=None):
    """Utilise le carnet ; renvoie ce qui est affiché après chaque réponse, et la sortie entière."""
    sortie = run(reponses, delai=3, avant=REPERES, fichiers=fichiers)
    suites = sortie.split("@@PYLAND@@")[1:]
    if not sortie.ok:
        assert "EOFError" not in sortie.erreurs, f"Avec les réponses {cite(reponses)}, le programme attend encore une réponse après le dernier « 5 », alors qu'il devrait s'arrêter. Le choix 5 fait-il un break ? Les questions sont-elles posées dans l'ordre de la consigne ?"
        explique(sortie.erreurs)
    assert sortie.ok, f"Ton programme s'arrête sur une erreur avec les réponses {cite(reponses)}. Exécute-le et lis le message."
    assert suites, "Ton programme ne demande rien pour l'instant : affiche le menu et demande le choix avec input(...)."
    assert len(suites) == len(reponses), f"Le programme s'arrête trop tôt, juste après la réponse « {reponses[len(suites) - 1]} ». Après chaque action, le menu doit revenir, jusqu'au choix 5."
    return suites, sortie


def constat(suite):
    affiche = suite.strip()
    return f"À ce moment-là, il affiche : « {affiche[:160]} »." if affiche else "À ce moment-là, il n'affiche rien."


def contient(suite, message):
    return simplifie(message) in simplifie(suite)


def verifie_connu(suites, positions):
    """Après un choix valable, « Choix inconnu » ne doit pas apparaître."""
    for position, choix in positions:
        assert not contient(suites[position], INCONNU), f"Le choix {choix} existe, mais le programme affiche aussi « {INCONNU} ». Utilise un seul if, puis elif pour les autres choix, et else à la fin."


def verifie_numero(suite, nom, telephone, quand):
    if telephone not in suite:
        assert not (telephone.startswith("0") and telephone[1:] in suite), f"Le numéro de {nom} a perdu son 0 du début. Garde le téléphone en texte : pas de int(...), et une colonne telephone TEXT."
        assert False, f"{quand}, le programme doit afficher son numéro, {telephone}. {constat(suite)}"


def verifie_liste(suite, attendus, quand):
    """`attendus` : les contacts (nom -> numéro) qui doivent être affichés, et eux seuls."""
    for nom, telephone in attendus.items():
        verifie_numero(suite, nom, telephone, f"{quand}, le choix 3 doit montrer {nom}")
        lignes = [ligne for ligne in suite.splitlines() if telephone in ligne]
        assert len(lignes) == 1, f"Le choix 3 affiche plusieurs fois le contact {nom} : une seule ligne par contact. {constat(suite)}"
        assert nom in lignes[0], f"Affiche le nom et le numéro sur la même ligne, par exemple « {nom} : {telephone} ». {constat(suite)}"
        autres = [autre for autre in attendus if autre != nom and autre in lignes[0]]
        assert not autres, f"Affiche un seul contact par ligne, avec une boucle. {constat(suite)}"
    assert not contient(suite, VIDE), f"Le carnet contient des contacts : le programme ne doit pas afficher « {VIDE} ». {constat(suite)}"


def test_menu(code, run):
    lire(code)
    suites, _ = utiliser(run, ["9", "bonjour", "5"])
    for position, choix in enumerate(("9", "bonjour")):
        assert contient(suites[position], INCONNU), f"Quand on choisit « {choix} », le programme doit afficher « {INCONNU} ». {constat(suites[position])}"
    assert contient(suites[2], FIN), f"Au choix 5, le programme doit afficher « {FIN} ». {constat(suites[2])}"
    verifie_connu(suites, [(2, "5")])


def test_ajouter_et_afficher(run):
    suites, _ = utiliser(run, [*ajouter(ZOE, OURS, ADAM), "3", "5"])
    suite = suites[9]
    verifie_liste(suite, NUMEROS, "Après trois ajouts")
    positions = [suite.index(NUMEROS[nom]) for nom in (ADAM, OURS, ZOE)]
    assert positions == sorted(positions), f"Affiche les contacts par ordre alphabétique : termine la phrase SQL par ORDER BY nom. {constat(suite)}"
    verifie_connu(suites, [(2, "1"), (9, "3")])

    suites, _ = utiliser(run, [*ajouter(ZOE), "1", ZOE, NOUVEAU, "3", "5"])
    assert NUMEROS[ZOE] not in suites[6], f"Quand on ajoute deux fois {ZOE}, le nouveau numéro doit remplacer l'ancien : supprime d'abord l'ancienne ligne, puis ajoute la nouvelle. {constat(suites[6])}"
    verifie_liste(suites[6], {ZOE: NOUVEAU}, f"Après avoir changé le numéro de {ZOE}")


def test_carnet_vide(run):
    suites, _ = utiliser(run, ["3", "5"])
    assert contient(suites[0], VIDE), f"Quand il n'y a aucun contact, le choix 3 doit afficher « {VIDE} ». {constat(suites[0])}"
    verifie_connu(suites, [(0, "3")])


def test_chercher(run):
    suites, _ = utiliser(run, [*ajouter(ZOE, OURS), "2", OURS, "2", "Max", "2", ZOE, "5"])
    for position, nom, autre in ((7, OURS, ZOE), (11, ZOE, OURS)):
        suite = suites[position]
        verifie_numero(suite, nom, NUMEROS[nom], f"Quand on cherche {nom}")
        assert NUMEROS[autre] not in suite, f"Quand on cherche {nom}, affiche seulement son numéro : ajoute WHERE nom = ? à ta phrase SQL. {constat(suite)}"
        assert not contient(suite, INTROUVABLE), f"{nom} est dans le carnet : le programme ne doit pas afficher « {INTROUVABLE} ». {constat(suite)}"
    absent = suites[9]
    assert contient(absent, INTROUVABLE), f"Quand on cherche Max, qui n'est pas dans le carnet, le programme doit afficher « {INTROUVABLE} ». {constat(absent)}"
    assert not any(NUMEROS[nom] in absent for nom in (ZOE, OURS)), f"Max n'est pas dans le carnet : n'affiche aucun numéro. {constat(absent)}"
    verifie_connu(suites, [(7, "2"), (9, "2")])


def test_supprimer(run):
    suites, _ = utiliser(run, [*ajouter(ZOE, OURS, ADAM), "4", "Max", "4", OURS, "3", "5"])
    absent, supprime, reste = suites[10], suites[12], suites[13]
    assert contient(absent, INTROUVABLE), f"Quand on supprime Max, qui n'est pas dans le carnet, le programme doit afficher « {INTROUVABLE} ». {constat(absent)}"
    assert not contient(absent, SUPPRIME), f"Max n'est pas dans le carnet : le programme ne doit pas afficher « {SUPPRIME} ». {constat(absent)}"
    assert contient(supprime, SUPPRIME), f"Quand on supprime {OURS}, le programme doit afficher « {SUPPRIME} ». {constat(supprime)}"
    assert not contient(supprime, INTROUVABLE), f"{OURS} est dans le carnet : le programme ne doit pas afficher « {INTROUVABLE} ». {constat(supprime)}"
    assert NUMEROS[OURS] not in reste, f"Après la suppression de {OURS}, il est toujours dans la liste : supprime sa ligne avec DELETE FROM contacts WHERE nom = ?. {constat(reste)}"
    assert not contient(reste, VIDE), "Supprimer un contact vide tout le carnet : ajoute WHERE nom = ? à ton DELETE."
    verifie_liste(reste, {ADAM: NUMEROS[ADAM], ZOE: NUMEROS[ZOE]}, f"Après la suppression de {OURS}")
    verifie_connu(suites, [(10, "4"), (12, "4")])


def lire_base(sortie):
    chemin = os.path.join(sortie.dossier, "carnet.db")
    assert os.path.exists(chemin), "Le fichier carnet.db n'existe pas : ouvre la base avec sqlite3.connect(\"carnet.db\")."
    connexion = sqlite3.connect(chemin)
    try:
        return dict(connexion.execute("SELECT nom, telephone FROM contacts"))
    except sqlite3.Error:
        return None
    finally:
        connexion.close()


def test_base(run):
    _, sortie = utiliser(run, [*ajouter(ZOE, OURS), "5"])
    contacts = lire_base(sortie)
    assert contacts is not None, "PyLand ne trouve pas les contacts dans carnet.db : la table doit s'appeler contacts, avec les colonnes nom et telephone (sans accent)."
    assert contacts, "Après deux ajouts, la table contacts est vide. Écris INSERT INTO contacts, puis connexion.commit() pour enregistrer."
    attendus = {nom: NUMEROS[nom] for nom in (ZOE, OURS)}
    assert contacts == attendus, f"Après avoir ajouté {ZOE} et {OURS}, la table doit contenir {attendus}. Elle contient : {contacts}."


def garde(sortie):
    """Les fichiers laissés par le programme, tels quels, pour le relancer avec."""
    contenus = {}
    for nom in os.listdir(sortie.dossier):
        chemin = os.path.join(sortie.dossier, nom)
        if os.path.isfile(chemin):
            with open(chemin, "rb") as fichier:
                contenus[nom] = fichier.read()
    return contenus


def test_relance(run):
    _, sortie = utiliser(run, [*ajouter(ZOE, OURS), "5"])
    suites, _ = utiliser(run, ["3", "5"], fichiers=garde(sortie))
    assert not contient(suites[0], VIDE), "On ajoute deux contacts, on quitte, on relance : le carnet est vide. As-tu écrit connexion.commit() après l'INSERT ?"
    verifie_liste(suites[0], {nom: NUMEROS[nom] for nom in (ZOE, OURS)}, "Quand on relance le programme")


def test_relance_apres_suppression(run):
    _, sortie = utiliser(run, [*ajouter(ZOE, OURS), "5"])
    _, sortie = utiliser(run, ["4", ZOE, "5"], fichiers=garde(sortie))
    suites, _ = utiliser(run, ["3", "5"], fichiers=garde(sortie))
    assert NUMEROS[ZOE] not in suites[0], f"On supprime {ZOE}, on quitte, on relance : ce contact est revenu. As-tu écrit connexion.commit() après le DELETE ?"
    verifie_liste(suites[0], {OURS: NUMEROS[OURS]}, f"Quand on relance après avoir supprimé {ZOE}")
