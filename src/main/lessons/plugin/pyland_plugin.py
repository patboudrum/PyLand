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
- ``output`` : raccourci pour ``run()`` (le programme est lancé sans réponse à ``input()``).

Fonction à importer dans ``tests.py`` (``from pyland_plugin import simplifie``) :

- ``simplifie(texte)`` : le texte sans majuscules, accents ni ponctuation, espaces réduits à un seul,
  lignes conservées. Sert à comparer un message sans refuser l'élève pour un point ou un accent.

Une même exécution (mêmes ``entrees``, ``delai``, ``ajout``, ``avant`` et ``fichiers``) n'est faite qu'une fois,
même si plusieurs tests la demandent. Un programme qui ne s'arrête pas fait échouer les tests qui en ont besoin,
avec un message clair, sans jamais bloquer pytest.

Chaque résultat de test est écrit dans le fichier ``PYLAND_RESULTS_FILE`` (une ligne JSON par
résultat), au fur et à mesure : si pytest est arrêté en route, ce qui avait fini reste lisible.
"""

import json
import os
import shutil
import subprocess
import sys
import threading
import unicodedata

import pytest

MAX_OUTPUT_BYTES = 1_000_000  # au-delà, la suite de la sortie est jetée (boucle d'affichage infinie)
MAX_FILE_BYTES = 1_000_000  # au-delà, la suite d'un fichier écrit par l'élève n'est pas lue
DEFAULT_RUN_TIMEOUT = 5.0
CREATE_NO_WINDOW = 0x08000000  # Windows : pas de fenêtre noire pour le programme de l'élève


def simplifie(texte):
    """Le texte sans majuscules, accents ni ponctuation ; les mots et les lignes restent séparés."""
    decompose = unicodedata.normalize("NFD", str(texte).casefold())
    sans_accents = "".join(c for c in decompose if not unicodedata.combining(c))
    lignes = "".join(c if c.isalnum() or c == "\n" else " " for c in sans_accents).split("\n")
    return "\n".join(" ".join(ligne.split()) for ligne in lignes).strip()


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


class _TooLong:
    def __init__(self, seconds):
        self.seconds = seconds


_executions = {}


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
    combined = os.path.join(os.path.dirname(student), f"_pyland_essai_{len(_executions)}.py")
    with open(combined, "w", encoding="utf-8", newline="\n") as f:
        f.write(text + "\n" + (ajout or "") + "\n")
    return combined


def _new_folder(fichiers):
    """Un dossier neuf pour une exécution : les fichiers de la leçon, puis ceux donnés par le test."""
    folder = os.path.join(os.path.dirname(os.path.dirname(_student_file())), "essais", str(len(_executions)))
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


def _execute(entrees, delai, ajout=None, avant=None, fichiers=None):
    seconds = _default_timeout() if delai is None else delai
    student = _program_file(ajout, avant)
    folder = _new_folder(fichiers)
    env = dict(os.environ)
    env.update(PYTHONIOENCODING="utf-8", PYTHONUNBUFFERED="1", PYTHONDONTWRITEBYTECODE="1")
    options = {}
    if os.name == "nt":
        options["creationflags"] = CREATE_NO_WINDOW
    else:
        options["start_new_session"] = True  # son propre groupe : on peut l'arrêter d'un coup

    process = subprocess.Popen(
        [sys.executable, "-u", student],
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
