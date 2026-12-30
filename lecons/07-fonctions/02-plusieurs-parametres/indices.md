# Indice 1

La fonction reçoit deux choses : le prénom, toujours donné, et le salut, qu'on peut oublier. Celui qu'on peut oublier se place en dernier. La fonction affiche elle-même le message.

# Indice 2

Entre les parenthèses du `def`, écris `prenom`, une virgule, puis `salut="Bonjour"`. Dans la fonction, un `print` avec une f-string qui contient les deux noms entre accolades. Ensuite, sans décalage, deux appels : le premier avec une seule valeur, le second avec deux.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
def commander(plat, boisson="eau"):
    print(f"{plat} avec {boisson}")


commander("Pizza")
commander("Salade", "jus")
```
