Un bouton sert à lancer quelque chose. Ce « quelque chose », c'est une **fonction** que tu écris, et que tu donnes au bouton avec `command` :

```python
import tkinter as tk

def saluer():
    message.config(text="Bonjour !")

fenetre = tk.Tk()

message = tk.Label(fenetre, text="...")
message.grid(row=0, column=0)

bouton = tk.Button(fenetre, text="Dis bonjour", command=saluer)
bouton.grid(row=1, column=0)

fenetre.mainloop()
```

Quand on clique, Tkinter appelle la fonction `saluer`, qui remplace `...` par `Bonjour !`.

## Sans parenthèses

On écrit `command=saluer`, **sans parenthèses**. Rappelle-toi la question du chapitre sur les fonctions : **qui lance la fonction ?** Ici, ce n'est pas toi, maintenant : c'est le bouton, plus tard, au moment du clic. Tu lui donnes donc la fonction elle-même.

Avec `command=saluer()`, Python lancerait la fonction tout de suite, une seule fois, avant même l'ouverture de la fenêtre. Ensuite, le bouton ne ferait plus rien, et aucune erreur ne te préviendrait. Si tu hésites, relis la leçon « Avec ou sans parenthèses ? ».

## Changer un élément

`config` modifie un élément déjà placé. On lui donne les mêmes réglages qu'à sa création :

```python
message.config(text="Au revoir !")
message.config(bg="yellow")
```

`bg` est la couleur du fond, et `fg` celle du texte. Leurs noms sont en anglais : `red`, `green`, `blue`, `yellow`, `black`, `white`...

Ne crée pas un nouveau `Label` à chaque clic : il se poserait par-dessus l'ancien. Change celui qui existe.

## Plusieurs boutons

Chaque bouton a sa propre fonction. Le programme ne se déroule plus seulement de haut en bas : c'est la personne qui clique qui décide de l'ordre.

## À toi de jouer

Le programme de départ montre une lampe éteinte. Ajoute deux boutons :

1. `Allumer` remplace le texte par `La lampe est allumée` ;
2. `Éteindre` remet `La lampe est éteinte`.

Écris une fonction pour chacun. Si tu veux, change aussi la couleur du fond, pour que la lampe brille vraiment !
