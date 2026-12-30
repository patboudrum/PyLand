# `code` : le texte du programme de l'élève ; `output` : ce qu'il a affiché (fournis par PyLand).
import io
import tokenize

from pyland_plugin import simplifie


def commentaires(code):
    """Les vrais commentaires du code (un `#` dans un texte entre guillemets n'en est pas un)."""
    try:
        jetons = tokenize.generate_tokens(io.StringIO(code).readline)
        return [jeton.string for jeton in jetons if jeton.type == tokenize.COMMENT]
    except Exception:
        return []


def test_commentaire_explicatif(code):
    # Un commentaire non vide, autre que la ligne désactivée.
    explicatifs = [c for c in commentaires(code) if "Message secret" not in c and c.strip("# ") != ""]
    assert explicatifs, "Ajoute une ligne de commentaire (qui commence par #) pour expliquer ce que fait le programme."


def test_ligne_desactivee(code):
    desactivees = [c for c in commentaires(code) if "print" in c and "Message secret" in c]
    assert desactivees, "La ligne print(\"Message secret\") doit rester dans le programme, mais en commentaire : mets un # au tout début de cette ligne."


def test_affichage(output):
    lignes = simplifie(output).splitlines()
    assert "message secret" not in lignes, "« Message secret » s'affiche encore : la ligne qui l'affiche doit être désactivée."
    assert lignes == ["bonjour", "au revoir"], "Le programme doit afficher « Bonjour » puis « Au revoir », chacun sur sa ligne."
