# `output` : ce que le programme de l'élève a affiché (fourni par PyLand).
from pyland_plugin import simplifie


def test_deux_lignes(output):
    lignes = output.strip().splitlines()
    assert len(lignes) == 2, f"Ton programme affiche {len(lignes)} ligne(s) : il en faut 2."


def test_contenu(output):
    assert simplifie(output).splitlines() == ["bonjour", "pyland"], "Les lignes doivent être « Bonjour » puis « PyLand »."
