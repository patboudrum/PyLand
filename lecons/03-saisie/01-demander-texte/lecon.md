Jusqu'ici, ton programme affichait toujours la même chose. Avec `input()`, il peut **poser une question** et attendre une réponse. Ce que l'utilisateur tape est rangé dans une variable :

```python
prenom = input("Comment t'appelles-tu ? ")
print(f"Salut {prenom} !")
```

Quand tu exécutes ce programme, la question s'affiche dans la console. Tape ta réponse dans le **champ de saisie** en bas de la console, puis appuie sur Entrée : le programme continue avec ta réponse.

Le texte entre les parenthèses d'`input` est la question posée. Il est facultatif : `input()` seul attend une réponse sans rien afficher.

## À toi de jouer

Écris un programme qui :

1. demande son prénom à l'utilisateur avec `input` ;
2. affiche `Bonjour, ` suivi de son prénom et de ` !`.

Si l'utilisateur répond `Léa`, le programme doit afficher :

```text
Bonjour, Léa !
```

Essaie-le avec ton prénom en cliquant sur **Exécuter**. Pour la vérification, PyLand répondra lui-même avec plusieurs prénoms : ton programme doit marcher pour tous, pas seulement pour le tien.
