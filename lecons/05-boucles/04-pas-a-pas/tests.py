# `run([...])` : lance le programme de l'élève en répondant à ses input() avec la liste donnée et
# renvoie ce qu'il a affiché (fourni par PyLand).
# Seul le résultat est jugé : la leçon ne peut pas savoir si l'élève a utilisé le pas à pas.
import re


def verifie(run, semaines):
    sortie = run([str(semaines)], delai=3)
    if "NameError" in sortie.erreurs or "UnboundLocalError" in sortie.erreurs:
        assert False, "Une variable est utilisée avant d'être créée : total doit exister, et valoir 0, avant qu'on lui ajoute la première semaine."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {semaines}. Exécute-le, réponds dans le champ de saisie et lis le message."
    nombres = re.findall(r"-?\d+", sortie)
    assert nombres, f"Ton programme n'affiche aucun nombre quand on répond {semaines} : affiche le total après la boucle."
    attendu = sum(range(1, semaines + 1))
    affiche = int(nombres[-1])
    if affiche == attendu:
        return
    assert affiche != semaines, f"Quand on répond {semaines}, il faut {attendu}, et ton programme affiche {affiche} : il ne reste que l'argent de la dernière semaine. Avance pas à pas et regarde total au début de chaque tour."
    assert False, f"Quand on répond {semaines}, le dernier nombre affiché est {affiche} au lieu de {attendu}. Avance pas à pas et regarde total changer."


def test_quatre_semaines(run):
    verifie(run, 4)


def test_autres_durees(run):
    verifie(run, 6)
    verifie(run, 2)
    verifie(run, 1)
