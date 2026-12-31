# Toutes les réponses sont données dès la première étape : une réponse en trop ne gêne pas.
from pyland_plugin import simplifie


def test_bonjour(run):
    assert simplifie("Bonjour Léa") in simplifie(run(["Léa", "12"])), "Affiche « Bonjour » suivi du prénom."


def test_utilise_int(code):
    assert "int(input" in code.replace(" ", ""), "Convertis l'âge avec int."


def test_age_suivant(run):
    assert "13" in run(["Léa", "12"]), "Pour 12 ans, affiche 13."


def test_majeur(run):
    assert "mineur" in run(["Léa", "12"]), "Pour 12 ans, affiche « mineur »."
    assert "majeur" in run(["Tom", "18"]), "Pour 18 ans, affiche « majeur »."
