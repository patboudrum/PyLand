# `code` : le texte du programme de l'élève ; `run(ajout="...")` : lance le programme, puis ces
# lignes, et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie

DEPART = [("Lait", 1, 4), ("Fromage", 5, 2)]
PAIN = ("Pain", 2, 3)


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def essayer(run, ajout=None):
    sortie = run(ajout=ajout)
    erreurs = sortie.erreurs
    if not sortie.ok:
        for nom in ("Article", "panier"):
            assert f"name '{nom}' is not defined" not in erreurs, f"Le nom {nom} a disparu : garde-le exactement comme dans le programme de départ."
        assert "'method'" not in erreurs, "Il manque les parenthèses pour appeler la méthode : article.total()."
        assert "and 'NoneType'" not in erreurs, "La méthode total ne renvoie rien : termine-la par return, avec le calcul."
        assert "'Article' object has no attribute 'total'" not in erreurs, "Python ne trouve pas la méthode total : garde son nom exact, et décale son def de 4 espaces pour qu'elle soit dans la classe."
        assert "Article.total()" not in erreurs, "La méthode total ne reçoit que self : écris def total(self): et appelle-la avec article.total()."
        assert "'int' object is not callable" not in erreurs, "Un nombre a pris la place de la méthode total : n'écris pas self.total = ..., renvoie le calcul avec return."
        assert "Article.__init__()" not in erreurs, "Un article a besoin de trois valeurs, dans l'ordre : Article(\"Pain\", 2, 3)."
        for nom in ("prix", "quantite"):
            assert f"name '{nom}' is not defined" not in erreurs, f"Dans une méthode, écris self.{nom}, avec self. devant."
        for genre in ("str", "dict", "list", "tuple"):
            assert f"'{genre}' object has no attribute" not in erreurs, "Le panier doit contenir seulement des articles : panier.append(Article(\"Pain\", 2, 3))."
        assert "'NoneType' object is not iterable" not in erreurs, "panier ne contient plus de liste : écris panier.append(...) tout seul sur sa ligne, sans « panier = » devant."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def valeur(sortie):
    texte = sortie.rsplit("@@", 1)[1].strip()
    try:
        return ast.literal_eval(texte)
    except (ValueError, SyntaxError):
        return texte


def test_total(code, run):
    lire(code)
    resultats = valeur(essayer(run, "print()\nprint('@@', repr([Article('Zoo', 7, 3).total(), Article('Lac', 10, 1).total()]))"))
    assert resultats != [None, None], "La méthode total ne renvoie rien : écris return self.prix * self.quantite (return, et non print)."
    assert resultats == [21, 10], f"Un article au prix de 7, en quantité 3, doit donner 21, et un article au prix de 10, en quantité 1, doit donner 10. Ta méthode total renvoie : {str(resultats).strip('[]')}."


def test_ajoute_pain(code, run):
    lire(code)
    ajout = "print()\nprint('@@', repr([(_a.nom, _a.prix, _a.quantite) if isinstance(_a, Article) else 0 for _a in panier]))"
    articles = valeur(essayer(run, ajout))
    assert 0 not in articles, "Le panier doit contenir seulement des articles : panier.append(Article(\"Pain\", 2, 3))."
    nouveaux = [article for article in articles if article not in DEPART]
    assert nouveaux, "Ajoute le pain au panier avec panier.append(Article(\"Pain\", 2, 3))."
    assert nouveaux == [PAIN], f"Il faut ajouter un seul article : Article(\"Pain\", 2, 3). Tu as ajouté : {str(nouveaux)[1:-1]}."
    assert len(articles) == 3, "Garde les deux articles de départ et ajoute seulement le pain."


def test_boucle(code):
    boucles = [n for n in ast.walk(lire(code)) if isinstance(n, (ast.For, ast.While, ast.comprehension))]
    assert boucles, "Parcours le panier avec une boucle : for article in panier: suivi des lignes décalées de 4 espaces."


def test_affichage(code, run):
    lire(code)
    sortie = essayer(run)
    assert sortie.strip(), "Ton programme n'affiche rien pour l'instant : parcours le panier et affiche chaque article."
    assert "bound method" not in sortie, "Il manque les parenthèses pour appeler la méthode : article.total()."
    assert " object at 0x" not in sortie, "Tu affiches l'objet entier. Affiche article.nom et article.total()."
    lignes = simplifie(sortie).splitlines()
    affiche = sortie.strip()[:120]
    totaux = [ligne for ligne in lignes if ligne.startswith("total")]
    assert len(totaux) <= 1, "Le total du panier s'affiche plusieurs fois : ne décale pas son print, pour qu'il s'exécute après la boucle."
    assert lignes == ["lait 4", "fromage 10", "pain 6", "total 20"], f"Le programme doit afficher « Lait : 4 », « Fromage : 10 », « Pain : 6 » puis « Total : 20 », un par ligne. Il affiche : « {affiche} »."
