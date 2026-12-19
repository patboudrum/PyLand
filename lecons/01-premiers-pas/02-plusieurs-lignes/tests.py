# BROUILLON : la façon dont les tests reçoivent le code de l'élève sera fixée à l'étape 5B.


def test_deux_lignes(output):
    assert len(output.strip().splitlines()) == 2


def test_contenu(output):
    assert output.strip().splitlines() == ["Bonjour", "PyLand"]
