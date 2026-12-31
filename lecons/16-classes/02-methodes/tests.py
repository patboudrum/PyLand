# `code` : le texte du programme de l'élève ; `run(ajout="...")` : lance le programme, puis ces
# lignes, et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def essayer(run, ajout=None):
    sortie = run(ajout=ajout)
    erreurs = sortie.erreurs
    if not sortie.ok:
        assert "name 'Compte' is not defined" not in erreurs, "La classe Compte a disparu : garde son nom exact."
        for nom in ("deposer", "retirer"):
            assert f"has no attribute '{nom}'" not in erreurs, f"Python ne trouve pas la méthode {nom} : garde son nom exact, et décale son def de 4 espaces pour qu'elle soit dans la classe."
            assert f"Compte.{nom}()" not in erreurs, f"La méthode {nom} reçoit self, puis le montant : écris def {nom}(self, montant):"
        assert "name 'self' is not defined" not in erreurs, "self n'est connu que dans une méthode qui le reçoit en premier : def deposer(self, montant):"
        assert "'solde'" not in erreurs, "Pour parler du solde dans une méthode, écris self.solde, avec self. devant, et garde self.solde = 0 dans __init__."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def valeurs(run, lignes):
    """Lance ces lignes après le programme et renvoie la liste qu'elles rangent dans `_r`."""
    sortie = essayer(run, lignes + "\nprint()\nprint('@@', repr(_r))")
    texte = sortie.rsplit("@@", 1)[1].strip()
    try:
        return ast.literal_eval(texte)
    except (ValueError, SyntaxError):
        assert False, "Le solde doit rester un nombre, et retirer doit renvoyer True ou False."


def test_deposer(code, run):
    lire(code)
    solde, autre = valeurs(run, "_a = Compte('Zoé')\n_b = Compte('Tom')\n_a.deposer(20)\n_a.deposer(5)\n_r = [_a.solde, _b.solde]")
    assert solde != 0, "Après deposer(20), le solde vaut toujours 0. Range le nouveau solde dans l'objet : self.solde = self.solde + montant."
    assert solde != 5, "Le deuxième dépôt efface le premier : ajoute le montant au solde, avec self.solde = self.solde + montant."
    assert solde == 25, f"Après deposer(20) puis deposer(5), le solde doit valoir 25. Il vaut : {solde}."
    assert autre == 0, "Déposer sur un compte change aussi les autres : le solde doit être dans l'objet (self.solde), pas dans la classe."


def test_retirer(code, run):
    lire(code)
    # Le solde est fixé directement : ce critère ne dépend pas de deposer.
    reponse, solde, tout, reste = valeurs(run, "_a = Compte('Zoé')\n_a.solde = 30\n_r = [_a.retirer(10), _a.solde]\n_r = _r + [_a.retirer(20), _a.solde]")
    assert solde != 30, "Avec 30 sur le compte, retirer(10) ne change pas le solde. Écris self.solde = self.solde - montant, avant le return."
    assert solde == 20, f"Avec 30 sur le compte, il doit rester 20 après retirer(10). Il reste : {solde}."
    assert reponse is not None, "Après un retrait réussi, retirer ne renvoie rien : ajoute return True."
    assert reponse is True, f"Quand il y a assez d'argent, retirer doit renvoyer True. Elle renvoie : {reponse}."
    assert tout is True and reste == 0, "On doit pouvoir retirer tout l'argent du compte : avec 20 sur le compte, retirer(20) est accepté. Vérifie ta comparaison."


def test_retrait_refuse(code, run):
    lire(code)
    reponse, solde = valeurs(run, "_a = Compte('Zoé')\n_a.solde = 30\n_r = [_a.retirer(31), _a.solde]")
    assert solde == 30, f"Avec 30 sur le compte, retirer(31) ne doit rien changer. Le solde vaut maintenant : {solde}. Vérifie avec if qu'il y a assez d'argent avant de l'enlever."
    assert reponse is not None, "Quand il n'y a pas assez d'argent, retirer ne renvoie rien : ajoute return False."
    assert reponse is False, f"Quand il n'y a pas assez d'argent, retirer doit renvoyer False. Elle renvoie : {reponse}."


def test_affichage(code, run):
    lire(code)
    sortie = essayer(run)
    lignes = simplifie(sortie).splitlines()
    affiche = sortie.strip()[:120] or "rien"
    assert lignes == ["retrait refuse", "solde 50"], f"Le programme doit afficher « Retrait refusé » puis « Solde : 50 ». Il affiche : « {affiche} ». Garde les lignes du bas du programme telles quelles."
