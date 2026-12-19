# Indice 1

On ne sait pas combien de propositions il faudra : c'est un travail pour `while`. La boucle continue **tant que la proposition n'est pas le secret**. Dans la boucle, un `if` / `else` choisit entre « Trop petit » et « Trop grand ». Une variable `essais` compte les propositions.

# Indice 2

Demande une première proposition **avant** la boucle (avec `int(input(...))`) et mets `essais` à 1. Dans la boucle : le `if` qui compare la proposition au secret, puis `essais = essais + 1`, puis une **nouvelle** demande de proposition (sinon la boucle ne s'arrête jamais). Le message `Bravo` se place après la boucle, sans décalage.

# Indice 3

Un exemple proche, avec un autre sujet (un mot de passe à deviner) :

```python
mot_de_passe = "soleil"
essai = input("Mot de passe : ")
while essai != mot_de_passe:
    print("Faux, recommence.")
    essai = input("Mot de passe : ")
print("Accès autorisé")
```
