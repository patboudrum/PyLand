# Indice 1

Il y a deux problèmes différents. Pour l'opération inconnue, pense au cas « tout le reste ». Pour la division, vérifie le deuxième nombre **avant** de calculer.

# Indice 2

`else`, tout à la fin, s'occupe de ce qu'aucun `if` ni `elif` n'a reconnu. Pour la division, deux solutions : un `if` / `else` décalé à l'intérieur du cas `"/"`, ou un cas de plus, placé avant, qui combine deux conditions avec `and`.

# Indice 3

Un exemple proche, avec un autre sujet (un distributeur de boissons) :

```python
stock_jus = 0
boisson = input("Eau ou jus ? ")
if boisson == "eau":
    print("Voici ton eau")
elif boisson == "jus":
    if stock_jus == 0:
        print("Il n'y a plus de jus")
    else:
        print("Voici ton jus")
else:
    print("Je ne connais pas cette boisson")
```
