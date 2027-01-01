Tes fenêtres fonctionnent, mais elles ont l'air un peu anciennes. **CustomTkinter** garde les mêmes idées que Tkinter, avec des boutons arrondis, de belles couleurs et un mode sombre.

```python
import customtkinter as ctk

def saluer():
    message.configure(text="Bonjour !")

ctk.set_appearance_mode("dark")

fenetre = ctk.CTk()
fenetre.title("Salut")

message = ctk.CTkLabel(fenetre, text="...")
message.grid(row=0, column=0, padx=20, pady=20)

bouton = ctk.CTkButton(fenetre, text="Dis bonjour", command=saluer)
bouton.grid(row=1, column=0, padx=20, pady=20)

fenetre.mainloop()
```

## Ce qui change

- `import customtkinter as ctk` remplace `import tkinter as tk`.
- Les éléments prennent `CTk` devant leur nom : `tk.Label` devient `ctk.CTkLabel`, `tk.Button` devient `ctk.CTkButton`, et `tk.Entry` devient `ctk.CTkEntry`.
- La fenêtre s'écrit `ctk.CTk()`.
- Pour changer un élément, on écrit `configure` en entier : `config` n'existe plus.

## Ce qui ne change pas

`title`, `grid`, `command` et `mainloop` s'utilisent comme avant. Tout ce que tu as appris dans le chapitre précédent te sert encore.

## Clair ou sombre

`ctk.set_appearance_mode(...)` choisit l'aspect de toute la fenêtre :

- `"light"` : clair ;
- `"dark"` : sombre ;
- `"system"` : comme le reste de ton ordinateur. C'est ce qui se passe si tu ne choisis rien.

Écris ces mots en anglais. Avec un mot inconnu, comme `"sombre"`, il ne se passe rien, et **aucune erreur** ne te prévient.

## En dehors de PyLand

Tkinter est installé avec Python, mais pas CustomTkinter. PyLand le fournit : ici, tu n'as rien à faire. Pour lancer ton programme ailleurs, il faut d'abord l'installer, une seule fois, avec cette commande à taper dans un **terminal** (pas dans ton programme) :

```text
pip install customtkinter
```

## À toi de jouer

Le programme de départ est la lampe du chapitre précédent, écrite avec Tkinter. Modernise-la :

1. remplace Tkinter par CustomTkinter partout : la fenêtre, le texte, les deux boutons et les fonctions ;
2. passe la fenêtre en mode sombre.

Exécute ton programme, et clique sur les deux boutons : ils doivent toujours marcher.
