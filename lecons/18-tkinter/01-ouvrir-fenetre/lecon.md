Jusqu'ici, tes programmes écrivaient dans la console. Les logiciels que tu utilises tous les jours ont des **fenêtres**. Python sait en ouvrir grâce à **Tkinter**, un module installé avec lui.

```python
import tkinter as tk

fenetre = tk.Tk()
fenetre.title("Météo")
fenetre.geometry("400x200")

message = tk.Label(fenetre, text="Il fait beau")
message.grid(row=0, column=0)

fenetre.mainloop()
```

Ligne par ligne :

- `import tkinter as tk` importe le module en lui donnant un nom plus court. `as` veut dire « en tant que » : ensuite, on écrit `tk` au lieu de `tkinter`.
- `tk.Tk()` crée la fenêtre. Attention à la majuscule de `Tk`.
- `title` change son titre, affiché tout en haut.
- `geometry` change sa taille : la largeur, un petit `x`, puis la hauteur, le tout dans un **texte** et sans espace.
- `tk.Label(...)` crée un texte à montrer. On donne d'abord la fenêtre qui le contient, puis `text=`.
- `grid(row=0, column=0)` **place** ce texte dans la fenêtre. Sans cette ligne, il existe, mais on ne le voit pas.
- `mainloop()` garde la fenêtre ouverte et attend que tu l'utilises. C'est toujours la **dernière ligne**.

## Un programme qui attend

Tant que la fenêtre est ouverte, le programme n'est pas terminé. Ferme-la avec sa croix, ou clique sur Arrêter dans PyLand.

## Plusieurs textes

Le numéro `row` est la ligne, comptée à partir de 0. Pour mettre un texte sous un autre, on change de ligne :

```python
conseil = tk.Label(fenetre, text="Prends tes lunettes !")
conseil.grid(row=1, column=0)
```

La prochaine leçon explique `grid` en détail.

## À toi de jouer

Écris un programme qui ouvre une fenêtre :

1. son titre est `Bienvenue` ;
2. elle mesure `300` de large et `150` de haut ;
3. elle montre le texte `Bonjour !`, et en dessous le texte `Ma première fenêtre`.

Exécute ton programme pour voir ta fenêtre, puis ferme-la. Vérifier regardera la fenêtre sans l'afficher.
