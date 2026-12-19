# `output` : ce que le programme de l'élève a affiché (fourni par PyLand).


def test_affiche_un_message(output):
    assert output.strip() != "", "Ton programme n'affiche rien pour l'instant."


def test_affiche_bonjour(output):
    affiche = output.strip()
    assert affiche != "", "Ton programme n'affiche rien pour l'instant."
    assert affiche == "Bonjour", f"Ton programme affiche « {affiche} » au lieu de « Bonjour »."
