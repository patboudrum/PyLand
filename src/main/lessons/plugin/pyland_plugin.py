"""Plugin pytest de PyLand : donne aux tests d'une leçon accès au code de l'élève.

Fixtures fournies aux fonctions de test :

- ``code``   : le texte du code de l'élève (pour vérifier qu'il utilise ``for``, ``if``...).
- ``run(entrees=None, delai=None, ajout=None, avant=None, fichiers=None)`` : exécute le code de l'élève dans un processus à
  part et renvoie ce qu'il a affiché. ``entrees`` est la liste des réponses données à ``input()``.
  ``delai`` : secondes avant d'abandonner (5 par défaut). ``ajout`` : lignes de Python ajoutées
  à la fin du programme de l'élève et exécutées dans le même processus (par exemple
  ``ajout="print(carre(5))"`` pour essayer une fonction que l'élève a écrite) ; l'élève ne voit
  jamais cet ajout. ``avant`` : lignes de Python exécutées **avant** le programme de l'élève, dans
  le même processus mais avec leurs propres variables (par exemple pour remplacer
  ``random.randint`` et fixer le hasard). Un ``import`` écrit dans ``avant`` ne profite donc pas au
  programme de l'élève : s'il a oublié le sien, il a bien l'erreur.
  Chaque exécution a son propre dossier courant, neuf, qui contient une copie des fichiers fournis
  avec la leçon. ``fichiers`` : dictionnaire nom -> texte qui en ajoute ou en remplace
  (``{"courses.txt": "pain\\nlait\\n"}``) ; la valeur ``None`` retire le fichier, et des octets
  (``bytes``) sont écrits tels quels, par exemple une base SQLite. Le texte renvoyé a aussi les attributs ``.erreurs`` (ce que Python a
  affiché en cas de plantage), ``.code_retour`` et ``.ok``, plus ``.fichiers`` : les fichiers présents
  à la fin (nom -> texte), et ``.dossier`` : leur dossier. Pour relancer le programme avec ce qu'il a
  laissé : ``run(fichiers=sortie.fichiers)``.
- ``fenetre(actions=None, delai=None, avant=None, fichiers=None)`` : exécute un programme Tkinter ou
  CustomTkinter sans montrer sa fenêtre, y fait les ``actions`` comme le ferait l'élève, puis ferme
  la fenêtre. Actions, à importer d'ici : ``cliquer("Dire bonjour")`` (bouton, case ou option, trouvé
  par son texte) et ``ecrire("Léa", champ=1)`` (remplace le contenu du champ de saisie, compté à
  partir de 1), ``choisir("Grande", liste=1)`` (menu déroulant) et ``deplacer(70, curseur=1)``. Renvoie une ``Fenetre`` : ``.titre``, ``.taille`` (``"300x200"``), ``.textes`` (ce
  qu'on lit dans la fenêtre), ``.montre(texte)`` (vrai si la fenêtre le montre, sans tenir compte
  des accents ni de la ponctuation), ``.elements`` et ``.trouver(sorte)``, ``.messages`` (boîtes de
  message), ``.mode`` (CustomTkinter : light, dark, ou system si rien n'est choisi),
  ``.colonnes_etirees`` et ``.lignes_etirees`` ({numéro: weight}), ``.fermee`` et ``.sortie`` (comme ``run()``). Un oubli courant (pas de fenêtre, pas de
  ``mainloop()``, bouton introuvable ou non placé, erreur pendant le clic) fait échouer le test avec
  un message pour l'élève.
- ``output`` : raccourci pour ``run()`` (le programme est lancé sans réponse à ``input()``).

À importer dans ``tests.py`` (``from pyland_plugin import simplifie``), comme ``cliquer`` et ``ecrire`` :

- ``simplifie(texte)`` : le texte sans majuscules, accents ni ponctuation, espaces réduits à un seul,
  lignes conservées. Sert à comparer un message sans refuser l'élève pour un point ou un accent.
- ``presque(textes, attendu)`` : le message « Tu y es presque... » si l'un des textes (``f.textes``) ne
  diffère de ``attendu`` que d'une ou deux lettres, sinon un texte vide.

Une même exécution (mêmes ``entrees``, ``delai``, ``ajout``, ``avant`` et ``fichiers``) n'est faite qu'une fois,
même si plusieurs tests la demandent. Un programme qui ne s'arrête pas fait échouer les tests qui en ont besoin,
avec un message clair, sans jamais bloquer pytest.

Chaque résultat de test est écrit dans le fichier ``PYLAND_RESULTS_FILE`` (une ligne JSON par
résultat), au fur et à mesure : si pytest est arrêté en route, ce qui avait fini reste lisible.
"""

import itertools
import json
import os
import shutil
import subprocess
import sys
import threading

import pytest

import pyland_fenetre
from pyland_fenetre import simplifie  # noqa: F401 -- importé d'ici par les tests des leçons

MAX_OUTPUT_BYTES = 1_000_000  # au-delà, la suite de la sortie est jetée (boucle d'affichage infinie)
MAX_FILE_BYTES = 1_000_000  # au-delà, la suite d'un fichier écrit par l'élève n'est pas lue
DEFAULT_RUN_TIMEOUT = 5.0
WINDOW_FACTOR = 2  # ouvrir une première fenêtre peut être lent : deux fois plus de temps
TKINTER_MISSING = (
    "Cette leçon ouvre une fenêtre, et ton Python n'a pas Tkinter. "
    "Ta réponse n'est pas en cause : réinstalle Python en gardant l'option « tcl/tk »."
)
CREATE_NO_WINDOW = 0x08000000  # Windows : pas de fenêtre noire pour le programme de l'élève


class Sortie(str):
    """Ce que le programme de l'élève a affiché, plus quelques détails."""

    erreurs: str = ""
    code_retour: int = 0
    dossier: str = ""

    @property
    def ok(self):
        """Vrai si le programme s'est terminé sans erreur."""
        return self.code_retour == 0

    @property
    def fichiers(self):
        """Les fichiers présents dans le dossier du programme à la fin : nom -> texte."""
        contenus = {}
        for entree in sorted(os.scandir(self.dossier), key=lambda e: e.name):
            if entree.is_file():
                with open(entree.path, "rb") as f:
                    contenus[entree.name] = _text([f.read(MAX_FILE_BYTES)])
        return contenus


class Element:
    """Un élément de la fenêtre : bouton, étiquette, champ de saisie..."""

    def __init__(self, infos):
        #: bouton, etiquette, champ, zone, case, option, liste, curseur, cadre ou autre
        self.sorte = infos["sorte"]
        self.classe = infos["classe"]  # « Button », « CTkButton »...
        self.texte = infos["texte"]
        self.valeur = infos["valeur"]  # contenu d'un champ, d'une zone, d'une liste ou d'un curseur
        self.place = infos["place"]  # faux : créé, mais jamais placé dans la fenêtre
        self.placement = infos["placement"]  # « grid », « pack », « place » ou « »
        self.grille = infos["grille"]  # row, column, columnspan, sticky...
        # Couleurs : « #rrggbb », « transparent », ou la liste [en mode clair, en mode sombre].
        self.fond = infos["fond"]
        self.couleur = infos["couleur"]  # celle du texte
        self.arrondi = infos["arrondi"]  # corner_radius (CustomTkinter)
        self.police = infos["police"]  # {"famille", "taille", "gras"}
        self.choix = infos["choix"]  # ce que propose une liste
        self.bornes = infos["bornes"]  # [début, fin] d'un curseur
        self.parent = None  # le cadre qui contient l'élément ; None : la fenêtre
        self.colonnes_etirees, self.lignes_etirees = _etirees(infos["poids"])

    @property
    def ligne(self):
        return self.grille.get("row")

    @property
    def colonne(self):
        return self.grille.get("column")

    def __repr__(self):
        return f"<{self.classe} {self.texte or self.valeur!r}>"


def _etirees(poids):
    """Colonnes et lignes qui s'étirent : {numéro: weight}."""
    return [{int(n): w for n, w in poids.get(nom, {}).items()} for nom in ("colonnes", "lignes")]


class Fenetre:
    """Ce que montre la fenêtre de l'élève après les actions demandées."""

    def __init__(self, infos, sortie):
        self.titre = infos["titre"]
        self.taille = infos["taille"]
        self.classe = infos["classe"]  # « Tk » ou « CTk »
        #: CustomTkinter : light, dark, ou system si le programme n'a rien choisi
        self.mode = infos["mode"]
        self.colonnes_etirees, self.lignes_etirees = _etirees(infos["poids"])
        self.elements = [Element(e) for e in infos["elements"]]
        for element, description in zip(self.elements, infos["elements"]):
            if description["parent"] is not None:
                element.parent = self.elements[description["parent"]]
        self.messages = infos["messages"]
        self.fermee = infos["fermee"]
        self.sortie = sortie

    @property
    def textes(self):
        """Les textes qu'on peut lire : ceux des éléments placés, sauf les vides."""
        return [e.texte for e in self.elements if e.place and e.texte]

    def montre(self, texte):
        """Vrai si un texte de la fenêtre contient ``texte``, aux accents et à la ponctuation près."""
        return any(simplifie(texte) in simplifie(t) for t in self.textes)

    def trouver(self, sorte):
        """Les éléments placés de cette sorte (« bouton », « champ »...), dans l'ordre de création."""
        return [e for e in self.elements if e.place and e.sorte == sorte]


def cliquer(texte):
    """Action : clique sur le bouton, la case ou l'option qui porte ce texte."""
    return {"action": "cliquer", "texte": str(texte)}


def ecrire(texte, champ=1):
    """Action : remplace le contenu d'un champ de saisie (le premier par défaut)."""
    return {"action": "ecrire", "texte": str(texte), "champ": champ}


def choisir(valeur, liste=1):
    """Action : choisit cette valeur dans un menu déroulant (le premier par défaut)."""
    return {"action": "choisir", "valeur": str(valeur), "numero": liste}


def deplacer(valeur, curseur=1):
    """Action : met un curseur sur cette valeur (le premier par défaut)."""
    return {"action": "deplacer", "valeur": valeur, "numero": curseur}


MAX_GAP = 2  # lettres d'écart : au-delà, c'est un autre texte, pas une faute de frappe


def _gap(a, b):
    """Nombre de lettres à ajouter, enlever ou changer pour passer de ``a`` à ``b``."""
    previous = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        current = [i]
        for j, y in enumerate(b, 1):
            current.append(min(previous[j] + 1, current[-1] + 1, previous[j - 1] + (x != y)))
        previous = current
    return previous[-1]


def presque(textes, attendu):
    """Le message pour l'élève si l'un des textes est ``attendu`` à une ou deux lettres près, sinon ""."""
    voulu = simplifie(attendu)
    for texte in textes:
        trouve = simplifie(texte)
        if abs(len(trouve) - len(voulu)) <= MAX_GAP and 0 < _gap(trouve, voulu) <= MAX_GAP:
            return (
                f"Tu y es presque : ta fenêtre affiche « {texte} » au lieu de « {attendu} ». "
                "Compare les deux textes lettre par lettre."
            )
    return ""


class _TooLong:
    def __init__(self, seconds):
        self.seconds = seconds


_executions = {}
_numbers = itertools.count()  # chaque exécution a son propre dossier


def _student_file():
    return os.environ["PYLAND_STUDENT_FILE"]


def _default_timeout():
    try:
        return float(os.environ.get("PYLAND_RUN_TIMEOUT", DEFAULT_RUN_TIMEOUT))
    except ValueError:
        return DEFAULT_RUN_TIMEOUT


def _kill_tree(process):
    """Arrête le programme de l'élève et tout ce qu'il a lancé."""
    try:
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/PID", str(process.pid), "/T", "/F"],
                capture_output=True,
                creationflags=CREATE_NO_WINDOW,
            )
        else:
            import signal

            os.killpg(process.pid, signal.SIGKILL)
    except Exception:
        pass
    try:
        process.kill()
    except Exception:
        pass


def _pump(stream, chunks):
    """Lit un flux jusqu'à sa fin en gardant au plus MAX_OUTPUT_BYTES."""
    kept = 0
    try:
        while True:
            data = stream.read1(65536)
            if not data:
                break
            if kept < MAX_OUTPUT_BYTES:
                chunks.append(data[: MAX_OUTPUT_BYTES - kept])
                kept += len(data)
    except (OSError, ValueError):
        pass


def _text(chunks):
    return b"".join(chunks).decode("utf-8", errors="replace").replace("\r\n", "\n")


def _program_file(ajout, avant):
    """Le fichier à lancer : celui de l'élève, ou une copie complétée par le test."""
    student = _student_file()
    if not ajout and not avant:
        return student
    with open(student, encoding="utf-8-sig") as f:
        text = f.read()
    if avant:
        # `exec` avec son propre dictionnaire : les noms créés par `avant` restent invisibles.
        text = f"exec({avant!r}, {{'__name__': '_pyland_avant'}})\n" + text
    # Un retour à la ligne puis l'ajout à gauche : il termine un bloc resté ouvert (`def`, `if`...).
    combined = os.path.join(os.path.dirname(student), f"_pyland_essai_{next(_numbers)}.py")
    with open(combined, "w", encoding="utf-8", newline="\n") as f:
        f.write(text + "\n" + (ajout or "") + "\n")
    return combined


def _new_folder(fichiers):
    """Un dossier neuf pour une exécution : les fichiers de la leçon, puis ceux donnés par le test."""
    folder = os.path.join(os.path.dirname(os.path.dirname(_student_file())), "essais", str(next(_numbers)))
    shutil.copytree(os.environ["PYLAND_FILES_DIR"], folder)
    for name, text in (fichiers or {}).items():
        path = os.path.join(folder, name)
        if isinstance(text, bytes):
            with open(path, "wb") as f:
                f.write(text)
        elif text is not None:
            with open(path, "w", encoding="utf-8", newline="\n") as f:
                f.write(text)
        elif os.path.exists(path):
            os.remove(path)
    return folder


def _execute(entrees, delai, ajout=None, avant=None, fichiers=None, pilote=None):
    """Lance le programme ; ``pilote`` : le script qui l'exécute à sa place, et ses arguments."""
    seconds = _default_timeout() if delai is None else delai
    student = _program_file(ajout, avant)
    folder = _new_folder(fichiers)
    env = dict(os.environ)
    env.update(PYTHONIOENCODING="utf-8", PYTHONUNBUFFERED="1", PYTHONDONTWRITEBYTECODE="1")
    # Les bibliothèques livrées avec PyLand, comme avec Exécuter (voir src/main/python/libraries.ts).
    chemins = [env.get("PYLAND_LIBRARIES_DIR"), env.get("PYTHONPATH")]
    env["PYTHONPATH"] = os.pathsep.join(chemin for chemin in chemins if chemin)
    options = {}
    if os.name == "nt":
        options["creationflags"] = CREATE_NO_WINDOW
    else:
        options["start_new_session"] = True  # son propre groupe : on peut l'arrêter d'un coup

    process = subprocess.Popen(
        [sys.executable, "-u", *([pilote[0], student, *pilote[1:]] if pilote else [student])],
        cwd=folder,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        env=env,
        **options,
    )
    out_chunks, err_chunks = [], []
    readers = [
        threading.Thread(target=_pump, args=(process.stdout, out_chunks), daemon=True),
        threading.Thread(target=_pump, args=(process.stderr, err_chunks), daemon=True),
    ]
    for reader in readers:
        reader.start()

    # Les réponses à input() : une par ligne, puis l'entrée est fermée (input() de trop = EOFError).
    answers = "" if not entrees else "\n".join(str(e) for e in entrees) + "\n"
    try:
        process.stdin.write(answers.encode("utf-8"))
        process.stdin.close()
    except OSError:
        pass  # le programme s'est déjà terminé

    try:
        process.wait(timeout=seconds)
    except subprocess.TimeoutExpired:
        _kill_tree(process)
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            pass
        return _TooLong(seconds)

    for reader in readers:
        reader.join(timeout=2)
    result = Sortie(_text(out_chunks))
    result.erreurs = _text(err_chunks)
    result.code_retour = process.returncode
    result.dossier = folder
    return result


@pytest.fixture(scope="session")
def code():
    with open(_student_file(), encoding="utf-8") as f:
        return f.read()


@pytest.fixture
def run():
    def _run(entrees=None, delai=None, ajout=None, avant=None, fichiers=None):
        given_files = tuple(sorted(fichiers.items())) if fichiers else None
        key = (tuple(entrees) if entrees is not None else None, delai, ajout, avant, given_files)
        if key not in _executions:
            _executions[key] = _execute(entrees, delai, ajout, avant, fichiers)
        outcome = _executions[key]
        if isinstance(outcome, _TooLong):
            seconds = int(outcome.seconds) if outcome.seconds == int(outcome.seconds) else outcome.seconds
            pytest.fail(
                f"Ton programme ne s'est pas arrêté après {seconds} secondes. "
                "Y a-t-il une boucle qui ne se termine jamais ?",
                pytrace=False,
            )
        return outcome

    return _run


@pytest.fixture
def output(run):
    return run()


_fenetres = {}


def _open_window(actions, delai, avant, fichiers):
    """Exécute le programme avec le pilote des fenêtres. Renvoie (ce qu'il a noté, sa sortie)."""
    base = os.path.join(os.path.dirname(os.path.dirname(_student_file())), "fenetres")
    os.makedirs(base, exist_ok=True)
    number = next(_numbers)
    request = os.path.join(base, f"{number}-demande.json")
    answer = os.path.join(base, f"{number}-resultat.json")
    with open(request, "w", encoding="utf-8") as f:
        # `avant` ajoute une ligne en tête du programme : les numéros de ligne en tiennent compte.
        json.dump({"actions": actions, "decalage": 1 if avant else 0}, f, ensure_ascii=False)
    seconds = _default_timeout() * WINDOW_FACTOR if delai is None else delai
    driver = [os.path.abspath(pyland_fenetre.__file__), request, answer]
    outcome = _execute(None, seconds, None, avant, fichiers, driver)
    try:
        with open(answer, encoding="utf-8") as f:
            return json.load(f), outcome
    except (OSError, ValueError):
        return None, outcome


def _window_problem(infos, outcome):
    """Ce qui empêche de juger la fenêtre, expliqué à l'élève ; None si tout va bien."""
    if isinstance(outcome, _TooLong):
        return (
            f"Ton programme ne répond plus après {outcome.seconds:g} secondes. "
            "Y a-t-il une boucle qui ne se termine jamais ?"
        )
    if infos is None:
        return "Ton programme s'est arrêté d'un coup, avant que sa fenêtre puisse être regardée."
    if infos["probleme"]:
        return infos["probleme"]
    erreur = infos["erreur"]
    if erreur:
        quand = erreur["geste"] or "Dans ta fenêtre"
        conseil = (
            "Exécute ton programme et fais la même chose pour lire l'explication."
            if erreur["geste"]
            else "Exécute ton programme pour lire l'explication."
        )
        return f"{quand}, ton programme fait une erreur{_where(erreur)}. {conseil}"
    if infos["plantage"]:
        return (
            f"Ton programme s'arrête sur une erreur{_where(infos['plantage'])}. "
            "Exécute-le pour lire l'explication."
        )
    if not infos["fenetre"]:
        return "Ton programme ne crée pas de fenêtre."
    if not infos["boucle"]:
        return "Ta fenêtre se referme aussitôt : il manque `mainloop()` à la fin du programme."
    return None


def _where(erreur):
    ligne = f"ligne {erreur['ligne']}, " if erreur["ligne"] else ""
    return f" ({ligne}{erreur['type']})"


@pytest.fixture
def fenetre():
    def _fenetre(actions=None, delai=None, avant=None, fichiers=None):
        actions = list(actions or [])
        key = json.dumps([actions, delai, avant, sorted((fichiers or {}).items())], default=repr)
        if key not in _fenetres:
            _fenetres[key] = _open_window(actions, delai, avant, fichiers)
        infos, outcome = _fenetres[key]
        if infos and infos.get("tkinter_absent"):
            _emit({"missing_tool": TKINTER_MISSING})
            pytest.fail(TKINTER_MISSING, pytrace=False)
        problem = _window_problem(infos, outcome)
        if problem:
            pytest.fail(problem, pytrace=False)
        return Fenetre(infos, outcome)

    return _fenetre


# --- Écriture des résultats -------------------------------------------------------------------


def _emit(record):
    with open(os.environ["PYLAND_RESULTS_FILE"], "a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")


def _message(report):
    """Raison de l'échec : le message de l'assertion ou de ``pytest.fail``, sans l'habillage."""
    longrepr = report.longrepr
    crash = getattr(longrepr, "reprcrash", None)
    text = crash.message if crash is not None else str(longrepr)
    if text.startswith("Failed: "):
        text = text[len("Failed: ") :]
    return text.strip()[:1000]


def pytest_runtest_logreport(report):
    name = report.nodeid.split("::")[-1]
    if report.when == "call":
        outcome = "passed" if report.passed else "skipped" if report.skipped else "failed"
    elif report.failed:
        outcome = "error"  # échec avant le test lui-même (fixture, par exemple)
    elif report.skipped:
        outcome = "skipped"
    else:
        return
    record = {"name": name, "outcome": outcome}
    if outcome in ("failed", "error"):
        record["message"] = _message(report)
    _emit(record)


def pytest_collectreport(report):
    if report.failed:
        _emit({"collect_error": _message(report)})
