# `output` : ce que le programme de l'élève a affiché (fourni par PyLand).
# `output.ok` est vrai quand le programme s'est terminé sans erreur.
from pyland_plugin import simplifie


def test_sans_erreur(output):
    assert output.ok, "Ton programme s'arrête sur une erreur : lis le message dans la console, corrige la ligne surlignée, puis exécute à nouveau."


def test_affichage(output):
    assert simplifie(output).splitlines() == ["bonjour", "au revoir"], "Le programme doit afficher « Bonjour » puis « Au revoir », chacun sur sa ligne."
