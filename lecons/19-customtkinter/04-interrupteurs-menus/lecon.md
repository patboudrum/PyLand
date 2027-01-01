CustomTkinter a des éléments que tu connais bien dans les réglages d'un téléphone : l'interrupteur, le curseur et le menu déroulant.

## L'interrupteur

`ctk.CTkSwitch` marche comme une case à cocher. Pas besoin de variable : on lui demande directement son état avec `get()`, qui donne `1` s'il est allumé et `0` s'il est éteint.

```python
import customtkinter as ctk

def changer_son():
    if son.get() == 1:
        etat.configure(text="Son activé")
    else:
        etat.configure(text="Son coupé")

fenetre = ctk.CTk()

son = ctk.CTkSwitch(fenetre, text="Son", command=changer_son)
son.grid(row=0, column=0, padx=20, pady=10)

etat = ctk.CTkLabel(fenetre, text="Son coupé")
etat.grid(row=1, column=0, padx=20, pady=10)

fenetre.mainloop()
```

## Le curseur

`ctk.CTkSlider` choisit un nombre entre deux limites, `from_` et `to`. Le tiret bas de `from_` est obligatoire, car `from` est déjà un mot de Python.

```python
def changer_taille(valeur):
    taille.configure(text=f"Taille : {int(valeur)}")

taille = ctk.CTkLabel(fenetre, text="Taille : 30")
taille.grid(row=2, column=0, padx=20, pady=10)

curseur = ctk.CTkSlider(fenetre, from_=10, to=50, command=changer_taille)
curseur.grid(row=3, column=0, padx=20, pady=10)
```

Regarde la fonction : elle a un **paramètre**, `valeur`. Un bouton ou un interrupteur lance sa fonction sans rien lui donner. Un curseur, lui, **donne la valeur choisie** à sa fonction. Tu écris toujours `command=changer_taille`, sans parenthèses : c'est le curseur qui ajoute la valeur.

Cette valeur est un nombre à virgule, comme `23.7`. `int(valeur)` enlève ce qui suit la virgule.

Au départ, le curseur est au milieu : ici, sur 30.

## Le menu

`ctk.CTkOptionMenu` propose une liste de textes, `values`. Lui aussi donne à sa fonction la valeur choisie :

```python
def changer_couleur(choix):
    if choix == "Rouge":
        taille.configure(text_color="red")
    else:
        taille.configure(text_color="blue")

couleurs = ctk.CTkOptionMenu(fenetre, values=["Rouge", "Bleu"], command=changer_couleur)
couleurs.grid(row=4, column=0, padx=20, pady=10)
```

## À toi de jouer

Écris la fenêtre de réglages d'un jeu :

1. un interrupteur `Mode sombre` passe la fenêtre en mode `"dark"` quand il est allumé, et la remet en mode `"light"` quand il est éteint ;
2. un curseur va de `0` à `100`, et le texte affiche le volume, par exemple `Volume : 70`, sans virgule ;
3. un menu propose `Français`, `English` et `Español`, et le mot affiché devient `Bonjour`, `Hello` ou `Hola`.

Le programme de départ contient déjà les deux textes à modifier.
