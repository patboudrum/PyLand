Jusqu'ici, ton programme exécutait toutes ses lignes, dans l'ordre. Avec `if` (« si »), il peut **choisir** ce qu'il fait :

```python
age = 15
if age >= 18:
    print("Tu es majeur.")
else:
    print("Tu es mineur.")
```

Cela se lit : « si `age` est supérieur ou égal à 18, affiche *Tu es majeur.* ; sinon, affiche *Tu es mineur.* ». Ce programme affiche `Tu es mineur.`

Pour comparer, Python utilise ces signes :

- `==` égal à (**deux** signes : un seul `=` sert à ranger une valeur dans une variable)
- `!=` différent de
- `<` plus petit que, `>` plus grand que
- `<=` plus petit ou égal, `>=` plus grand ou égal

Trois choses à respecter :

- la ligne `if ...` et la ligne `else` se terminent par `:` ;
- les lignes qui dépendent du `if` ou du `else` sont **décalées** de 4 espaces (c'est l'indentation) : l'éditeur les décale tout seul quand tu appuies sur Entrée après un `:`, et `Maj+Tab` fait reculer une ligne ;
- `else` s'écrit tout à gauche, au même niveau que le `if`.

## À toi de jouer

Le programme de départ demande l'âge de l'utilisateur. Écris la suite pour que :

- si l'âge est **18 ou plus**, il affiche `Tu es majeur.` ;
- sinon, il affiche `Tu es mineur.`

Attention au cas limite : une personne qui a exactement 18 ans est majeure. PyLand testera plusieurs âges, dont 17 et 18.
