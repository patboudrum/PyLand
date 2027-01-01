Avec CustomTkinter, chaque élément a déjà de belles couleurs. Mais tu peux choisir les tiennes.

```python
import customtkinter as ctk

fenetre = ctk.CTk()

titre = ctk.CTkLabel(fenetre, text="Pizzeria", text_color="red", font=("Arial", 32, "bold"))
titre.grid(row=0, column=0, padx=20, pady=20)

bouton = ctk.CTkButton(fenetre, text="Commander", fg_color="orange", text_color="black", corner_radius=10)
bouton.grid(row=1, column=0, padx=20, pady=20)

fenetre.mainloop()
```

## Les couleurs

- `fg_color` est la couleur du **fond** de l'élément.
- `text_color` est la couleur du **texte**.
- `hover_color` est la couleur du fond quand la souris passe sur un bouton.

Attention, c'est un piège : avec Tkinter, `fg` était la couleur du texte. Avec CustomTkinter, `fg_color` est celle du **fond**. Les réglages `bg` et `fg` n'existent plus.

Les noms de couleurs sont les mêmes qu'avant, en anglais : `"red"`, `"orange"`, `"darkblue"`, `"darkgreen"`... Tu verras aussi des codes, comme `"#ff8800"` : ils permettent de choisir une nuance précise.

## La police

`font` attend des parenthèses avec le nom de la police, sa taille, et `"bold"` si tu veux du gras :

```python
titre.configure(font=("Arial", 32, "bold"))
```

## Les coins

`corner_radius` arrondit les coins. Avec `0`, ils sont carrés ; plus le nombre est grand, plus ils sont ronds. Le maximum est la moitié de la hauteur du bouton : `14` pour un bouton ordinaire, dont les côtés deviennent alors des demi-cercles.

## Une couleur pour chaque mode

Un bleu foncé se lit bien sur un fond clair, mais presque pas sur un fond sombre. Tu peux donc donner **deux couleurs** entre parenthèses : la première pour le mode clair, la seconde pour le mode sombre.

```python
titre.configure(text_color=("darkred", "pink"))
```

CustomTkinter prend la bonne tout seul.

## À toi de jouer

Le programme de départ montre la carte de visite d'une photographe, toute simple. Décore-la :

1. le nom `Zoé Martin` est écrit avec la police `Arial`, en taille `28` et en gras ;
2. le métier `Photographe` est en `darkblue` en mode clair, et en `orange` en mode sombre ;
3. le bouton `Me contacter` a un fond `darkgreen`, un texte `white`, et des coins bien ronds, de `14`.

Pour voir les deux couleurs du métier, exécute ton programme, puis remplace `"light"` par `"dark"` et recommence.
