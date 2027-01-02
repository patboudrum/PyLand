# `fenetre(actions, fichiers={...})` : exécute le programme sans montrer sa fenêtre, dans un dossier
# neuf qui contient `fichiers`, y fait les actions, puis rend ce que la fenêtre contient ;
# `f.sortie.dossier` : ce dossier (fournis par PyLand).
# Projet en étapes : ces tests décrivent le carnet terminé ; ceux d'une étape n'utilisent que les
# boutons déjà programmés à ce moment-là.
import ast
import os
import sqlite3

import pytest
from pyland_plugin import cliquer, ecrire, presque, simplifie

ZOE, OURS, ADAM = "Zoé", "L'Ours", "Adam"
NUMEROS = {ZOE: "0612345678", OURS: "07 98 76 54 32", ADAM: "01 44 55 66 77"}
NOUVEAU = "06 00 11 22 33"
AJOUTER, CHERCHER, SUPPRIMER = "Ajouter", "Chercher", "Supprimer"
VIDE, SANS_NOM = "Le carnet est vide", "Écris un nom"
AJOUTE, INTROUVABLE, SUPPRIME = "Contact ajouté", "Contact introuvable", "Contact supprimé"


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


# --- Ce que contient la fenêtre -----------------------------------------------------------------


def place(element):
    """La place d'un élément, cadres compris, pour lire la fenêtre de haut en bas et de gauche à droite."""
    chemin = []
    while element is not None:
        chemin.insert(0, (element.ligne, element.colonne))
        element = element.parent
    return chemin


def numeros_des_champs(f):
    """Les numéros du champ du nom et de celui du téléphone : le nom est placé le premier."""
    champs = f.trouver("champ")
    places = [place(c) for c in champs]
    ordre = list(range(len(champs)))
    if all(None not in case for chemin in places for case in chemin):  # sinon : ordre du programme
        ordre.sort(key=lambda n: places[n])
    return [n + 1 for n in ordre[:2]]


def verifier_champs_et_boutons(f):
    champs = f.trouver("champ")
    assert len(champs) >= 2, f"Il faut deux champs de saisie, un pour le nom et un pour le téléphone : j'en trouve {len(champs)}. Glisse « Champ de saisie » dans une case de la fenêtre."
    textes = [e.texte for e in f.trouver("bouton")]
    for nom in (AJOUTER, CHERCHER, SUPPRIMER):
        if not any(simplifie(t) == simplifie(nom) for t in textes):
            assert not presque(textes, nom), presque(textes, nom)
            assert False, f"Aucun bouton ne porte le texte « {nom} » : glisse un bouton dans la fenêtre, puis change son réglage Texte."


def verifier_textes(f):
    textes = f.trouver("etiquette")
    assert len(textes) >= 2, f"Il faut deux textes, un pour les messages et un pour la liste des contacts : j'en trouve {len(textes)}. Glisse « Texte » dans une case de la fenêtre."


def textes_de(f):
    return [e.texte for e in f.trouver("etiquette")]


def constat(f):
    textes = [f"« {' / '.join(t.strip().splitlines())} »" for t in textes_de(f) if t.strip()]
    return f"Les textes de la fenêtre : {', '.join(textes)}." if textes else "Les textes de la fenêtre sont vides."


def verifier_message(f, attendu, quand):
    if not f.montre(attendu):
        assert not f.sortie.strip(), f"{quand}, ton programme écrit dans la console. Remplace print par une ligne qui change le texte de la fenêtre : message.configure(text=...), avec le nom de ton texte."
        assert not presque(f.textes, attendu), presque(f.textes, attendu)
        assert False, f"{quand}, la fenêtre doit afficher « {attendu} ». {constat(f)}"


def verifier_absent(f, message, quand):
    assert not f.montre(message), f"{quand}, la fenêtre ne doit pas afficher « {message} ». {constat(f)}"


def verifier_liste(f, attendus, quand):
    """`attendus` : les contacts (nom -> numéro) que la liste doit montrer, un par ligne."""
    textes = textes_de(f)
    for nom, telephone in attendus.items():
        if not any(telephone in t for t in textes):
            assert not any(telephone[1:] in t for t in textes), f"Le numéro de {nom} a perdu son 0 du début. Garde le téléphone en texte : pas de int(...), et une colonne telephone TEXT."
            assert False, f"{quand}, la liste doit montrer {nom} et son numéro, {telephone}. {constat(f)}"
    listes = [t for t in textes if all(telephone in t for telephone in attendus.values())]
    assert listes, f"{quand}, tous les contacts doivent être dans le même texte, celui de la liste. Ajoute-les un par un dans une variable, puis donne-la à la liste après la boucle. {constat(f)}"
    lignes = listes[0].splitlines()
    for nom, telephone in attendus.items():
        siennes = [ligne for ligne in lignes if telephone in ligne]
        assert len(siennes) == 1, f"{quand}, la liste montre plusieurs fois {nom} : une seule ligne par contact. {constat(f)}"
        assert not any(autre in siennes[0] for autre in attendus.values() if autre != telephone), f"Mets un seul contact par ligne : ajoute \\n après chaque contact. {constat(f)}"
        assert nom in siennes[0], f"Mets le nom et le numéro sur la même ligne, par exemple « {nom} : {telephone} ». {constat(f)}"
    positions = [listes[0].index(attendus[nom]) for nom in sorted(attendus)]
    assert positions == sorted(positions), f"Range la liste par ordre alphabétique : termine la phrase SQL par ORDER BY nom. {constat(f)}"
    assert not f.montre(VIDE), f"{quand}, le carnet contient des contacts : la fenêtre ne doit pas afficher « {VIDE} ». {constat(f)}"


# --- Utiliser le carnet -------------------------------------------------------------------------


@pytest.fixture
def carnet(code, fenetre):
    """Utilise le carnet : `carnet((bouton, nom, telephone), ..., fichiers=...)`."""

    def utiliser(*gestes, fichiers=None):
        verifier_commandes(code)
        depart = fenetre()
        verifier_champs_et_boutons(depart)
        verifier_textes(depart)
        champ_nom, champ_telephone = numeros_des_champs(depart)
        actions = []
        for bouton, nom, *telephone in gestes:
            actions.append(ecrire(nom, champ=champ_nom))
            actions += [ecrire(t, champ=champ_telephone) for t in telephone]
            actions.append(cliquer(bouton))
        return fenetre(actions, fichiers=fichiers)

    return utiliser


def ajouts(*noms):
    return [(AJOUTER, nom, NUMEROS[nom]) for nom in noms]


def garde(f):
    """Les fichiers laissés par le programme, tels quels, pour le relancer avec."""
    contenus = {}
    for nom in sorted(os.listdir(f.sortie.dossier)):
        chemin = os.path.join(f.sortie.dossier, nom)
        if os.path.isfile(chemin):
            with open(chemin, "rb") as fichier:
                contenus[nom] = fichier.read()
    return contenus


def lire_base(f):
    chemin = os.path.join(f.sortie.dossier, "carnet.db")
    assert os.path.exists(chemin), "Le fichier carnet.db n'existe pas : ouvre la base avec sqlite3.connect(\"carnet.db\")."
    connexion = sqlite3.connect(chemin)
    try:
        return dict(connexion.execute("SELECT nom, telephone FROM contacts"))
    except sqlite3.Error:
        return None
    finally:
        connexion.close()


def remplir(carnet):
    """Un carnet de trois contacts, ajoutés avec le programme de l'élève."""
    un_seul = carnet(*ajouts(ZOE))
    try:
        return un_seul, carnet(*ajouts(ZOE, OURS, ADAM))
    except pytest.fail.Exception:
        pass
    # Zoé seule ne pose pas de problème : c'est l'apostrophe, ou le fait d'ajouter plusieurs contacts.
    carnet(*ajouts(ZOE, ADAM))
    assert False, f"Ajouter {ZOE} fonctionne, mais ajouter {OURS} provoque une erreur : l'apostrophe casse ta phrase SQL. Mets un « ? » à la place de chaque valeur, et donne les valeurs dans une liste : [nom, telephone]."


def rempli(carnet):
    """Les fichiers de ce carnet, une fois la fenêtre fermée."""
    fichiers = garde(remplir(carnet)[1])
    verifier_liste(carnet(fichiers=fichiers), NUMEROS, "Quand on relance le programme après trois ajouts")
    return fichiers


# --- Étape 1 ------------------------------------------------------------------------------------


def test_champs_et_boutons(fenetre):
    verifier_champs_et_boutons(fenetre())


def test_textes(fenetre):
    verifier_textes(fenetre())


# --- Étape 2 ------------------------------------------------------------------------------------


def test_carnet_vide(carnet):
    f = carnet()
    if not f.montre(VIDE):
        assert not presque(f.textes, VIDE), presque(f.textes, VIDE)
        assert False, f"À l'ouverture, un carnet sans contact doit afficher « {VIDE} ». As-tu appelé ta fonction d'affichage sous la zone du concepteur, avant fenetre.mainloop() ? {constat(f)}"


def test_ajouter(carnet):
    depart = carnet()
    un_seul, trois = remplir(carnet)
    if textes_de(un_seul) == textes_de(depart) and not un_seul.sortie.strip():
        assert lire_base(un_seul), f"Un clic sur « {AJOUTER} » ne change rien : choisis ce bouton dans le dessin, clique sur « Créer une fonction », puis complète cette fonction."
    contacts = lire_base(un_seul)
    assert contacts is not None, "PyLand ne trouve pas les contacts dans carnet.db : la table doit s'appeler contacts, avec les colonnes nom et telephone (sans accent)."
    assert contacts != {NUMEROS[ZOE]: ZOE}, "Le nom et le téléphone sont inversés. Dans la fenêtre, le champ du nom doit être le premier, et celui du téléphone à droite ou en dessous."
    verifier_message(un_seul, AJOUTE, "Après un ajout")
    verifier_liste(un_seul, {ZOE: NUMEROS[ZOE]}, f"Après avoir ajouté {ZOE}")
    assert contacts, "Après un ajout, la table contacts est vide. Écris INSERT INTO contacts, puis connexion.commit() pour enregistrer."
    verifier_liste(trois, NUMEROS, "Après trois ajouts")

    f = carnet(*ajouts(ZOE, ADAM), (AJOUTER, ZOE, NOUVEAU))
    assert not any(NUMEROS[ZOE] in t for t in textes_de(f)), f"Quand on ajoute deux fois {ZOE}, le nouveau numéro doit remplacer l'ancien : supprime d'abord l'ancienne ligne, puis ajoute la nouvelle. {constat(f)}"
    verifier_liste(f, {ADAM: NUMEROS[ADAM], ZOE: NOUVEAU}, f"Après avoir changé le numéro de {ZOE}")


def test_nom_vide(carnet):
    f = carnet((AJOUTER, "", NOUVEAU))
    verifier_message(f, SANS_NOM, f"Quand le champ du nom est vide et qu'on clique sur « {AJOUTER} »")
    verifier_absent(f, AJOUTE, "Quand le champ du nom est vide")
    contient = any(NOUVEAU in t for t in textes_de(f)) or lire_base(f)
    assert not contient, f"Quand le champ du nom est vide, il ne faut rien ajouter : range le contact seulement dans le else. {constat(f)}"
    f = carnet((AJOUTER, "", NOUVEAU), *ajouts(ZOE))
    verifier_absent(f, SANS_NOM, "Une fois le nom écrit et le contact ajouté")


def test_relance(carnet):
    f = carnet(fichiers=garde(remplir(carnet)[1]))
    assert not f.montre(VIDE), "On ajoute des contacts, on ferme, on relance : le carnet est vide. As-tu écrit connexion.commit() après l'INSERT ?"
    verifier_liste(f, NUMEROS, "Quand on relance le programme")


# --- Étape 3 ------------------------------------------------------------------------------------


def verifier_trouve(f, avant, nom):
    quand = f"Quand on cherche {nom}"
    autres = [NUMEROS[autre] for autre in NUMEROS if autre != nom]
    nouveaux = [t for t in textes_de(f) if t not in textes_de(avant)]
    if not any(NUMEROS[nom] in t for t in nouveaux):
        assert not f.sortie.strip(), f"{quand}, ton programme écrit dans la console. Remplace print par une ligne qui change le texte des messages : message.configure(text=...)."
        assert nouveaux, f"Un clic sur « {CHERCHER} » ne change rien : choisis ce bouton dans le dessin, clique sur « Créer une fonction », puis complète cette fonction."
        assert not any(a in t for t in nouveaux for a in autres), f"{quand}, la fenêtre montre le numéro de quelqu'un d'autre : ajoute WHERE nom = ? à ta phrase SQL. {constat(f)}"
        assert False, f"{quand}, le texte des messages doit montrer son numéro, {NUMEROS[nom]}. {constat(f)}"
    assert any(NUMEROS[nom] in t and not any(a in t for a in autres) for t in nouveaux), f"{quand}, affiche seulement son numéro : ajoute WHERE nom = ? à ta phrase SQL. {constat(f)}"
    verifier_absent(f, INTROUVABLE, f"{quand}, qui est dans le carnet")


def test_chercher(carnet):
    fichiers = rempli(carnet)
    avant = carnet(fichiers=fichiers)
    verifier_trouve(carnet((CHERCHER, OURS), fichiers=fichiers), avant, OURS)
    f = carnet((CHERCHER, "Max"), fichiers=fichiers)
    verifier_message(f, INTROUVABLE, "Quand on cherche Max, qui n'est pas dans le carnet")
    f = carnet((CHERCHER, "Max"), (CHERCHER, ZOE), fichiers=fichiers)
    verifier_trouve(f, avant, ZOE)


# --- Étape 4 ------------------------------------------------------------------------------------


def verifier_suppression(f, quand):
    assert not any(NUMEROS[OURS] in t for t in textes_de(f)), f"{quand}, {OURS} est toujours dans la liste. {constat(f)}"
    assert not f.montre(VIDE), "Supprimer un contact vide tout le carnet : ajoute WHERE nom = ? à ton DELETE."
    verifier_liste(f, {nom: NUMEROS[nom] for nom in (ADAM, ZOE)}, quand)


def test_supprimer(carnet):
    fichiers = rempli(carnet)
    avant = carnet(fichiers=fichiers)
    f = carnet((SUPPRIMER, OURS), fichiers=fichiers)
    if textes_de(f) == textes_de(avant) and not f.sortie.strip():
        assert OURS not in (lire_base(f) or {}), f"Un clic sur « {SUPPRIMER} » ne change rien : choisis ce bouton dans le dessin, clique sur « Créer une fonction », puis complète cette fonction."
    verifier_message(f, SUPPRIME, f"Quand on supprime {OURS}")
    verifier_absent(f, INTROUVABLE, f"Quand on supprime {OURS}, qui est dans le carnet")
    if any(NUMEROS[OURS] in t for t in textes_de(f)):
        assert OURS in (lire_base(f) or {}), f"{OURS} est bien supprimé de la base, mais la liste le montre encore : appelle ta fonction d'affichage à la fin de la fonction du bouton."
    verifier_suppression(f, f"Après la suppression de {OURS}")

    f = carnet((SUPPRIMER, "Max"), fichiers=fichiers)
    verifier_message(f, INTROUVABLE, "Quand on supprime Max, qui n'est pas dans le carnet")
    verifier_absent(f, SUPPRIME, "Quand on supprime Max, qui n'est pas dans le carnet")
    verifier_liste(f, NUMEROS, "Après avoir voulu supprimer Max, qui n'est pas dans le carnet")


def test_relance_apres_suppression(carnet):
    f = carnet((SUPPRIMER, OURS), fichiers=rempli(carnet))
    f = carnet(fichiers=garde(f))
    assert not any(NUMEROS[OURS] in t for t in textes_de(f)), f"On supprime {OURS}, on ferme, on relance : ce contact est là. Il faut un DELETE avec son nom, puis connexion.commit()."
    verifier_suppression(f, f"Quand on relance après avoir supprimé {OURS}")
