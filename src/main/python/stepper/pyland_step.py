"""Lanceur de l'exécution pas à pas de PyLand.

Usage : python pyland_step.py <dossier contenant debugpy> <hôte> <port> <programme de l'élève>

Il connecte debugpy à PyLand, puis exécute le programme comme le ferait `python programme.py` :
même `__main__`, même `sys.path`, mêmes messages d'erreur. Lancer directement `python -m debugpy`
ajouterait une trentaine de lignes internes à chaque erreur de l'élève.
"""

import os
import sys
import types


def _connect(library, host, port):
    # debugpy vient de l'environnement de PyLand : son dossier est retiré aussitôt, pour que
    # l'élève n'y voie pas des modules (pytest...) absents de son propre Python.
    sys.path.insert(0, library)
    try:
        import debugpy
    finally:
        sys.path.remove(library)
    debugpy.configure(subProcess=False)
    debugpy.connect((host, port))
    debugpy.wait_for_client()
    return debugpy


def _student_traceback(error, program):
    """La pile d'appels à partir du programme de l'élève, sans les lignes de ce lanceur."""
    tb = error.__traceback__
    while tb is not None and tb.tb_frame.f_code.co_filename != program:
        tb = tb.tb_next
    return tb


def main():
    library, host, port, program = sys.argv[1:5]
    debugpy = _connect(library, host, int(port))

    sys.argv = [program]
    sys.path[0] = os.path.dirname(program)
    module = types.ModuleType("__main__")
    module.__file__ = program
    module.__builtins__ = __builtins__
    sys.modules["__main__"] = module

    try:
        with open(program, "rb") as file:
            source = file.read()
        code = compile(source, program, "exec")
        # Première pause, ici : PyLand entre ensuite dans le programme, donc sur sa première ligne
        # qui s'exécute, même s'il commence par des commentaires.
        debugpy.breakpoint()
        exec(code, module.__dict__)
    except SystemExit:
        raise
    except BaseException as error:
        error.__traceback__ = _student_traceback(error, program)
        sys.excepthook(type(error), error, error.__traceback__)
        sys.exit(1)


# Gardé en vie : une fois remplacé dans `sys.modules`, ce module serait sinon vidé par Python.
_launcher = sys.modules["__main__"]
main()
