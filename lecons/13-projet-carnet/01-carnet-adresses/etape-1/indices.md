# Indice 1

Presque tous les programmes à menu ont la même forme : une boucle qui tourne sans fin et, dedans, le menu, la question, puis le tri des choix. Un seul choix fait sortir de la boucle.

# Indice 2

Écris `while True:`. Dedans, décalés de 4 espaces : l'appel `afficher_menu()`, la question avec `input`, puis un `if` / `else`. Dans le cas du choix `4`, affiche le message, puis écris `break`.

# Indice 3

Un exemple proche, avec un autre sujet (un distributeur) :

```python
while True:
    print("c : café, q : quitter")
    touche = input("Ta touche ? ")
    if touche == "c":
        print("Voici ton café")
    elif touche == "q":
        print("Bonne journée")
        break
    else:
        print("Cette touche ne fait rien")
```
