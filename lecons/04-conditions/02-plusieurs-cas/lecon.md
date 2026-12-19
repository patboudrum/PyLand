Un `if` avec un `else` ne gère que **deux** cas. Pour en gérer davantage, on ajoute des `elif` (de l'anglais *else if*, « sinon si ») :

```python
temperature = 25
if temperature < 10:
    print("Il fait froid.")
elif temperature < 25:
    print("Il fait bon.")
else:
    print("Il fait chaud.")
```

Python teste les conditions **dans l'ordre**, et s'arrête à la première qui est vraie. Ici, `25` n'est ni inférieur à 10, ni inférieur à 25 : le programme affiche `Il fait chaud.` On peut mettre autant de `elif` qu'on veut ; `else` (facultatif) est toujours en dernier et couvre tout le reste.

Pour combiner plusieurs conditions en une seule :

- `and` : les deux doivent être vraies (`age >= 12 and age < 18`) ;
- `or` : au moins une doit être vraie (`jour == "samedi" or jour == "dimanche"`) ;
- `not` : inverse une condition (`not age >= 18`).

## À toi de jouer

Le programme de départ demande une note sur 20. Écris la suite pour afficher **une seule** de ces réponses :

- `Note invalide` si la note est inférieure à 0 **ou** supérieure à 20 ;
- `Très bien` à partir de 16 ;
- `Bien` à partir de 12 ;
- `Passable` à partir de 10 ;
- `Insuffisant` sinon.

Le programme teste les cas dans l'ordre : réfléchis à celui qui doit passer en premier. PyLand essaiera beaucoup de notes, y compris les valeurs limites (16, 12, 10, 0, 20…).
