"""Pilote des fenêtres : exécute un programme Tkinter ou CustomTkinter à la place d'un élève.

Usage : python pyland_fenetre.py <programme> <demande.json> <résultat.json>

Lancé par ``pyland_plugin.py`` (fixture ``fenetre``) dans le processus du programme de l'élève. Il
prépare Tkinter, puis exécute le programme comme le ferait ``python programme.py`` :

- les fenêtres existent vraiment mais restent invisibles ;
- ``mainloop()`` fait les actions demandées (écrire, cliquer), note ce que la fenêtre contient, puis
  la ferme : le programme continue alors jusqu'à sa dernière ligne ;
- les boîtes de message ne s'ouvrent pas : leur texte est noté, et la réponse est « oui » ou « OK ».

CustomTkinter n'est jamais importé ici : ses éléments sont reconnus au nom de leur classe.
"""

import json
import os
import sys
import traceback
import types
import unicodedata

# Nom de classe -> sorte d'élément, du plus précis au plus général (cherché dans toute la parenté).
SORTES = [
    ("Combobox", "liste"),
    ("CTkButton", "bouton"),
    ("CTkLabel", "etiquette"),
    ("CTkEntry", "champ"),
    ("CTkTextbox", "zone"),
    ("CTkCheckBox", "case"),
    ("CTkSwitch", "case"),
    ("CTkRadioButton", "option"),
    ("CTkOptionMenu", "liste"),
    ("CTkComboBox", "liste"),
    ("CTkSlider", "curseur"),
    ("CTkFrame", "cadre"),
    ("CTkScrollableFrame", "cadre"),
    ("Checkbutton", "case"),
    ("Radiobutton", "option"),
    ("Button", "bouton"),
    ("Label", "etiquette"),
    ("Entry", "champ"),
    ("Scale", "curseur"),
    ("Text", "zone"),
    ("Labelframe", "cadre"),
    ("LabelFrame", "cadre"),
    ("Frame", "cadre"),
]
CLIQUABLES = ("bouton", "case", "option")
MAX_CASES = 20  # lignes et colonnes regardées dans chaque grille

resultat = {
    "fenetre": False,  # une fenêtre a été créée
    "boucle": False,  # mainloop() a été appelé
    "fermee": False,  # le programme a fermé lui-même sa fenêtre
    "titre": "",
    "taille": "",
    "classe": "",  # « Tk » ou « CTk »
    "mode": "",  # mode choisi avec CustomTkinter : light, dark, ou system si rien n'est choisi
    "poids": {},  # colonnes et lignes de la fenêtre qui s'étirent
    "elements": [],
    "messages": [],
    "probleme": None,  # une action impossible, expliquée à l'élève
    "erreur": None,  # une erreur dans une fonction appelée par la fenêtre
    "plantage": None,  # une erreur qui a arrêté le programme
}


def simplifie(texte):
    """Le texte sans majuscules, accents ni ponctuation ; les mots et les lignes restent séparés."""
    decompose = unicodedata.normalize("NFD", str(texte).casefold())
    sans_accents = "".join(c for c in decompose if not unicodedata.combining(c))
    lignes = "".join(c if c.isalnum() or c == "\n" else " " for c in sans_accents).split("\n")
    return "\n".join(" ".join(ligne.split()) for ligne in lignes).strip()


class Impossible(Exception):
    """Une action demandée ne peut pas être faite ; le message est destiné à l'élève."""


def _parente(widget):
    return [classe.__name__ for classe in type(widget).__mro__]


def _est_ctk(widget):
    return any(classe.__module__.startswith("customtkinter") for classe in type(widget).__mro__)


def _sorte(widget):
    parente = _parente(widget)
    if _est_ctk(widget):
        # Tous les éléments de CustomTkinter sont faits à partir d'un cadre de Tkinter.
        parente = [nom for nom in parente if nom.startswith("CTk")]
    return next((sorte for nom, sorte in SORTES if nom in parente), "autre")


def _parcourir(widget, visible=True):
    """Les éléments contenus dans ``widget``, avec s'ils sont placés dans la fenêtre."""
    for enfant in widget.winfo_children():
        parente = _parente(enfant)
        if "CTkCanvas" in parente:
            continue  # dessin interne de CustomTkinter
        place = visible and enfant.winfo_manager() != ""
        yield enfant, place
        # Un bouton de CustomTkinter est fait de plusieurs morceaux de Tkinter : on n'y entre pas.
        contenant = "CTkFrame" in parente or "CTkToplevel" in parente or "CTkTabview" in parente
        if contenant or not _est_ctk(enfant) or "CTkScrollableFrame" in parente:
            yield from _parcourir(enfant, place)


def _option(widget, nom):
    try:
        return widget.cget(nom)
    except Exception:
        return None  # cet élément n'a pas cette option


def _texte(widget):
    variable = _option(widget, "textvariable")
    if variable:
        try:
            # CustomTkinter rend la variable elle-même, Tkinter son nom.
            valeur = variable.get() if hasattr(variable, "get") else widget.getvar(str(variable))
            return str(valeur)
        except Exception:
            pass
    texte = _option(widget, "text")
    return "" if texte is None else str(texte)


def _valeur(widget, sorte):
    try:
        if sorte in ("champ", "liste", "curseur"):
            return widget.get()
        if sorte == "zone":
            return widget.get("1.0", "end-1c")
    except Exception:
        pass
    return None


def _couleur(widget, *noms):
    """La première de ces options qui existe, sous la forme « #rrggbb ».

    CustomTkinter accepte aussi un couple (mode clair, mode sombre) : on rend alors une liste.
    """
    for nom in noms:
        couleur = _option(widget, nom)
        if couleur in (None, ""):
            continue
        if isinstance(couleur, (list, tuple)):
            return [_hexa(widget, c) for c in couleur]
        return _hexa(widget, couleur)
    return None


def _hexa(widget, couleur):
    try:
        return "#" + "".join(f"{valeur >> 8:02x}" for valeur in widget.winfo_rgb(str(couleur)))
    except Exception:
        return str(couleur)  # « transparent »


def _police(widget):
    police = _option(widget, "font")
    if police in (None, ""):
        return None
    try:
        if isinstance(police, (list, tuple)):
            famille, taille, *styles = police
            gras = "bold" in " ".join(str(s) for s in styles).split()
        else:
            if not hasattr(police, "cget"):  # Tkinter rend un texte
                import tkinter.font

                police = tkinter.font.Font(root=widget, font=police)
            famille, taille = police.cget("family"), police.cget("size")
            gras = police.cget("weight") == "bold"
        return {"famille": str(famille), "taille": abs(int(taille)), "gras": gras}
    except Exception:
        return None


def _poids(widget):
    """Les colonnes et les lignes de ce contenant qui s'étirent (``weight`` différent de 0)."""
    poids = {}
    for nom, lire in (("colonnes", "grid_columnconfigure"), ("lignes", "grid_rowconfigure")):
        try:
            valeurs = {n: int(getattr(widget, lire)(n)["weight"]) for n in range(MAX_CASES)}
        except Exception:
            valeurs = {}
        poids[nom] = {n: valeur for n, valeur in valeurs.items() if valeur}
    return poids


def _mode():
    """Le mode choisi avec ``set_appearance_mode`` ; un mot inconnu y est ignoré sans erreur."""
    if "customtkinter" not in sys.modules:
        return ""
    try:
        suivi = sys.modules["customtkinter"].AppearanceModeTracker
        if suivi.appearance_mode_set_by == "system":
            return "system"
        return "dark" if suivi.get_mode() == 1 else "light"
    except Exception:
        return ""


def _tout_decrire(fenetre):
    elements = list(_parcourir(fenetre))
    numeros = {str(widget): numero for numero, (widget, _) in enumerate(elements)}
    descriptions = []
    for widget, place in elements:
        parent = widget.master
        while parent is not None and str(parent) not in numeros:
            parent = parent.master
        description = _decrire(widget, place)
        description["parent"] = None if parent is None else numeros[str(parent)]
        descriptions.append(description)
    return descriptions


def _decrire(widget, place):
    sorte = _sorte(widget)
    grille = {}
    if widget.winfo_manager() == "grid":
        infos = widget.grid_info()
        grille = {
            nom: infos[nom] if isinstance(infos[nom], (int, float)) else str(infos[nom])
            for nom in ("row", "column", "rowspan", "columnspan", "sticky", "padx", "pady")
            if nom in infos
        }
    return {
        "sorte": sorte,
        "classe": type(widget).__name__,
        "texte": "" if sorte in ("champ", "zone", "liste") else _texte(widget),
        "valeur": _valeur(widget, sorte),
        "place": place,
        "placement": widget.winfo_manager(),
        "grille": grille,
        "fond": _couleur(widget, "fg_color" if _est_ctk(widget) else "bg"),
        "couleur": _couleur(widget, "text_color", "fg"),
        "arrondi": _option(widget, "corner_radius"),
        "police": _police(widget),
        "poids": _poids(widget) if sorte == "cadre" else {},
        "choix": _choix(widget) if sorte == "liste" else [],
        "bornes": _bornes(widget) if sorte == "curseur" else None,
    }


def _choix(widget):
    return [str(choix) for choix in _option(widget, "values") or ()]


def _bornes(widget):
    nom = "from_" if _est_ctk(widget) else "from"
    return [_option(widget, nom), _option(widget, "to")]


def _bloque(widget):
    return str(_option(widget, "state")) in ("disabled", "readonly")


def _cliquer(fenetre, texte):
    trouves = [
        (widget, place)
        for widget, place in _parcourir(fenetre)
        if _sorte(widget) in CLIQUABLES and simplifie(_texte(widget)) == simplifie(texte)
    ]
    if not trouves:
        raise Impossible(f"Je ne trouve pas de bouton « {texte} » dans ta fenêtre.")
    places = [widget for widget, place in trouves if place]
    if not places:
        raise Impossible(
            f"« {texte} » est créé mais pas placé dans la fenêtre : il manque `.grid()` ou `.pack()`."
        )
    widget = places[0]
    if _bloque(widget):
        raise Impossible(f"« {texte} » est désactivé : on ne peut pas cliquer dessus.")
    (widget.invoke if hasattr(widget, "invoke") else widget.toggle)()


def _ecrire(fenetre, texte, numero):
    champs = [(w, p) for w, p in _parcourir(fenetre) if _sorte(w) in ("champ", "zone")]
    places = [widget for widget, place in champs if place]
    if numero > len(places):
        if numero <= len(champs):
            raise Impossible(
                "Un champ de saisie est créé mais pas placé dans la fenêtre : "
                "il manque `.grid()` ou `.pack()`."
            )
        if not places:
            raise Impossible("Je ne trouve pas de champ de saisie dans ta fenêtre.")
        raise Impossible(f"Il faut {numero} champs de saisie dans ta fenêtre, j'en trouve {len(places)}.")
    widget = places[numero - 1]
    if _bloque(widget):
        raise Impossible("Un champ de saisie est bloqué : on ne peut pas écrire dedans.")
    debut = "1.0" if _sorte(widget) == "zone" else 0
    widget.delete(debut, "end")
    widget.insert(debut, texte)


def _numero(fenetre, sorte, numero, nom):
    """L'élément placé numéro ``numero`` (à partir de 1) de cette sorte ; ``nom`` : pour les messages."""
    trouves = [(w, p) for w, p in _parcourir(fenetre) if _sorte(w) == sorte]
    places = [widget for widget, place in trouves if place]
    if numero > len(places):
        if numero <= len(trouves):
            raise Impossible(
                f"Un {nom} est créé mais pas placé dans la fenêtre : il manque `.grid()` ou `.pack()`."
            )
        if not places:
            raise Impossible(f"Je ne trouve pas de {nom} dans ta fenêtre.")
        raise Impossible(f"Il faut {numero} éléments de type « {nom} » dans ta fenêtre, j'en trouve {len(places)}.")
    if _bloque(places[numero - 1]) and str(_option(places[numero - 1], "state")) != "readonly":
        raise Impossible(f"Un {nom} est désactivé : on ne peut pas l'utiliser.")
    return places[numero - 1]


def _prevenir(widget):
    """CustomTkinter donne la valeur choisie à la fonction, mais seulement quand la souris s'en sert."""
    fonction = _option(widget, "command")
    if _est_ctk(widget) and fonction:
        fonction(widget.get())


def _choisir(fenetre, valeur, numero):
    widget = _numero(fenetre, "liste", numero, "menu")
    choix = next((c for c in _choix(widget) if simplifie(c) == simplifie(valeur)), None)
    if choix is None:
        raise Impossible(f"Ton menu ne propose pas « {valeur} ».")
    widget.set(choix)
    if _est_ctk(widget):
        _prevenir(widget)
    else:
        widget.event_generate("<<ComboboxSelected>>")


def _deplacer(fenetre, valeur, numero):
    widget = _numero(fenetre, "curseur", numero, "curseur")
    debut, fin = _bornes(widget)
    if not min(debut, fin) <= valeur <= max(debut, fin):
        raise Impossible(
            f"Ton curseur va de {debut:g} à {fin:g} : on ne peut pas le mettre sur {valeur:g}."
        )
    # À la souris, CustomTkinter donne toujours un nombre à virgule : 70.0, jamais 70.
    widget.set(float(valeur) if _est_ctk(widget) else valeur)
    _prevenir(widget)


def _ligne_eleve(tb, programme, decalage):
    """Numéro de la dernière ligne du programme de l'élève dans une pile d'appels."""
    ligne = None
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == programme:
            ligne = tb.tb_lineno - decalage
        tb = tb.tb_next
    return ligne


def _decrire_erreur(erreur, programme, decalage):
    ligne = _ligne_eleve(erreur.__traceback__, programme, decalage)
    if ligne is None and isinstance(erreur, SyntaxError) and erreur.lineno is not None:
        ligne = erreur.lineno - decalage
    return {"type": type(erreur).__name__, "message": str(erreur), "ligne": ligne}


def _preparer_tkinter(tkinter, demande, programme):
    """Remplace ce qui montrerait une fenêtre ou attendrait un clic."""
    import tkinter.commondialog
    import tkinter.messagebox

    actions, decalage = demande["actions"], demande["decalage"]
    racines = []
    etat = {"action": None, "quitte": False, "arret": None}

    creer_tk, creer_toplevel = tkinter.Tk.__init__, tkinter.Toplevel.__init__
    lire_geometrie, lire_etat = tkinter.Wm.wm_geometry, tkinter.Wm.wm_state
    lire_attributs = tkinter.Wm.wm_attributes

    def init_tk(self, *args, **options):
        creer_tk(self, *args, **options)
        tkinter.Wm.wm_withdraw(self)
        racines.append(self)
        resultat["fenetre"] = True

    def init_toplevel(self, *args, **options):
        creer_toplevel(self, *args, **options)
        tkinter.Wm.wm_withdraw(self)

    def geometrie(self, newGeometry=None):
        # Une fenêtre invisible mesure toujours 1x1 : on rend la taille demandée par le programme.
        if newGeometry is None:
            return getattr(self, "_pyland_geometrie", None) or lire_geometrie(self)
        self._pyland_geometrie = str(newGeometry)
        return lire_geometrie(self, newGeometry)

    def etat_fenetre(self, newstate=None):
        return lire_etat(self) if newstate is None else ""

    def attributs(self, *args, **options):
        # Le plein écran, par exemple, rendrait la fenêtre visible.
        return "" if len(args) > 1 or options else lire_attributs(self, *args)

    def rien(self, *args, **options):
        return None

    tkinter.Tk.__init__, tkinter.Toplevel.__init__ = init_tk, init_toplevel
    tkinter.Wm.wm_geometry = tkinter.Wm.geometry = geometrie
    tkinter.Wm.wm_state = tkinter.Wm.state = etat_fenetre
    tkinter.Wm.wm_attributes = tkinter.Wm.attributes = attributs
    tkinter.Wm.wm_deiconify = tkinter.Wm.deiconify = rien
    # Impossibles sur une fenêtre invisible.
    tkinter.Misc.grab_set = tkinter.Misc.grab_set_global = tkinter.Misc.wait_visibility = rien

    def boite(title=None, message=None, _icon=None, _type=None, **options):
        resultat["messages"].append("\n".join(str(t) for t in (title, message) if t))
        sorte = str(_type or options.get("type") or "ok")
        return {"yesno": "yes", "yesnocancel": "yes", "retrycancel": "retry"}.get(sorte, "ok")

    tkinter.messagebox._show = boite
    tkinter.commondialog.Dialog.show = lambda self, **options: ""  # choix d'un fichier : annulé

    afficher_erreur = tkinter.Tk.report_callback_exception

    def erreur_de_fonction(self, exc, val, tb):
        if resultat["erreur"] is None:
            val = val.with_traceback(tb)
            resultat["erreur"] = {
                **_decrire_erreur(val, programme, decalage),
                "geste": etat["action"],
            }
        afficher_erreur(self, exc, val, tb)

    tkinter.Tk.report_callback_exception = erreur_de_fonction

    appeler = tkinter.CallWrapper.__call__

    def appel(self, *args):
        # `exit()` dans une fonction : hors de mainloop(), Tcl en ferait une erreur incompréhensible.
        try:
            return appeler(self, *args)
        except SystemExit as arret:
            etat["arret"] = arret

    tkinter.CallWrapper.__call__ = appel

    def quitter(self):
        etat["quitte"] = True

    tkinter.Misc.quit = quitter

    def ouverte(fenetre):
        try:
            return not etat["quitte"] and bool(fenetre.winfo_exists())
        except tkinter.TclError:
            return False

    def utiliser(fenetre):
        """Fait les actions, comme l'élève avec sa souris et son clavier."""
        fenetre.update()
        for action in actions:
            if resultat["erreur"] is not None:
                return
            if not ouverte(fenetre):
                raise Impossible("Ta fenêtre s'est fermée trop tôt.")
            try:
                if action["action"] == "cliquer":
                    etat["action"] = f"Quand on clique sur « {action['texte']} »"
                    _cliquer(fenetre, action["texte"])
                elif action["action"] == "choisir":
                    etat["action"] = f"Quand on choisit « {action['valeur']} »"
                    _choisir(fenetre, action["valeur"], action["numero"])
                elif action["action"] == "deplacer":
                    etat["action"] = "Quand on déplace le curseur"
                    _deplacer(fenetre, action["valeur"], action["numero"])
                else:
                    etat["action"] = None
                    _ecrire(fenetre, action["texte"], action["champ"])
            except (Impossible, SystemExit):
                raise
            except Exception as erreur:
                # CustomTkinter appelle la fonction directement : l'erreur remonte jusqu'ici.
                if ouverte(fenetre):
                    fenetre._root().report_callback_exception(
                        type(erreur), erreur, erreur.__traceback__
                    )
            if ouverte(fenetre):
                fenetre.update()
            if etat["arret"]:
                raise etat["arret"]

    def boucle(self, n=0):
        if resultat["boucle"]:
            return  # un second mainloop() : la fenêtre a déjà été utilisée
        resultat["boucle"] = True
        fenetre = self._root()
        try:
            utiliser(fenetre)
        except Impossible as raison:
            resultat["probleme"] = str(raison)
        except SystemExit:
            resultat["fermee"] = True
            raise
        if ouverte(fenetre):
            # Par la classe : `fenetre.title = "..."` (au lieu d'un appel) a pu masquer la méthode.
            resultat["titre"] = type(fenetre).title(fenetre)
            resultat["taille"] = type(fenetre).geometry(fenetre).split("+")[0]
            resultat["classe"] = type(fenetre).__name__
            resultat["mode"] = _mode()
            resultat["poids"] = _poids(fenetre)
            resultat["elements"] = _tout_decrire(fenetre)
        else:
            resultat["fermee"] = True
        for racine in racines:
            try:
                racine.destroy()
            except Exception:
                pass  # déjà fermée par le programme

    tkinter.Misc.mainloop = boucle
    tkinter.mainloop = lambda n=0: tkinter._get_default_root("run the main loop").mainloop(n)


def main():
    programme, fichier_demande, fichier_resultat = sys.argv[1:4]
    with open(fichier_demande, encoding="utf-8") as f:
        demande = json.load(f)

    def noter():
        with open(fichier_resultat, "w", encoding="utf-8") as f:
            json.dump(resultat, f, ensure_ascii=False)

    try:
        import tkinter
    except ImportError:
        resultat["tkinter_absent"] = True
        noter()
        return

    _preparer_tkinter(tkinter, demande, programme)

    sys.argv = [programme]
    sys.path[0] = os.path.dirname(programme)
    module = types.ModuleType("__main__")
    module.__file__ = programme
    module.__builtins__ = __builtins__
    sys.modules["__main__"] = module
    try:
        with open(programme, "rb") as f:
            source = f.read()
        exec(compile(source, programme, "exec"), module.__dict__)
    except SystemExit:
        raise
    except BaseException as erreur:
        resultat["plantage"] = _decrire_erreur(erreur, programme, demande["decalage"])
        traceback.print_exception(erreur)
        sys.exit(1)
    finally:
        noter()


if __name__ == "__main__":
    # Gardé en vie : une fois remplacé dans `sys.modules`, ce module serait sinon vidé par Python.
    _pilote = sys.modules["__main__"]
    main()
