# BROUILLON : la façon dont les tests reçoivent le code de l'élève sera fixée à l'étape 5B.
# Ici, `output` est ce que le programme de l'élève a affiché.


def test_affiche_un_message(output):
    assert output.strip() != ""


def test_affiche_bonjour(output):
    assert output.strip() == "Bonjour"
