Faut-il écrire `saluer` ou `saluer()` ? Les deux existent, et ne veulent pas dire la même chose. Se tromper est très courant, d'autant que Python ne le signale pas toujours.

## La recette et le plat

Une fonction ressemble à une **recette** de cuisine.

- `saluer`, **sans** parenthèses, c'est la recette elle-même. On peut la ranger ou la donner à quelqu'un, mais rien ne cuit.
- `saluer()`, **avec** parenthèses, veut dire « cuisine-la maintenant ». La fonction s'exécute, et `saluer()` est remplacé par ce qu'elle renvoie.

```python
def lancer_de():
    return 4

print(lancer_de())
print(lancer_de)
```

La première ligne affichée est `4`, le résultat. La seconde ressemble à `<function lancer_de at 0x...>` : Python te montre la fonction elle-même. Quand tu vois `<function`, il manque presque toujours des parenthèses.

## Des parenthèses oubliées

```python
def saluer():
    print("Bonjour !")

saluer
```

Ce programme n'affiche **rien**, et Python ne signale aucune erreur. La dernière ligne nomme la recette, mais personne ne la cuisine. Il fallait écrire `saluer()`.

Même vides, les parenthèses sont donc nécessaires pour lancer une fonction.

## Donner une fonction à une autre

Parfois, on veut vraiment donner la recette, pour que quelqu'un d'autre la cuisine :

```python
def compte_a_rebours(action):
    print("3... 2... 1...")
    action()

compte_a_rebours(saluer)
```

Ce programme affiche `3... 2... 1...`, puis `Bonjour !`. Suis le trajet :

1. `compte_a_rebours(saluer)` donne la fonction `saluer`, sans la lancer ;
2. dans `compte_a_rebours`, le paramètre `action` désigne donc `saluer` ;
3. `action()` la lance, au bon moment.

## Des parenthèses en trop

Avec `compte_a_rebours(saluer())`, tout se dérègle. Python commence par ce qui est entre les parenthèses : `Bonjour !` s'affiche **avant** le compte à rebours. Ensuite, `compte_a_rebours` reçoit le résultat de `saluer()`. Comme `saluer` n'a pas de `return`, ce résultat est `None`, c'est-à-dire « rien ». Et on ne peut pas lancer « rien » : `action()` provoque une `TypeError`.

## La question à te poser

**Qui lance la fonction ?**

- **Moi, maintenant** : je mets des parenthèses. `saluer()`
- **Quelqu'un d'autre, plus tard** : je n'en mets pas. `compte_a_rebours(saluer)`

Tu retrouveras cette question avec les fenêtres : on donne une fonction à un bouton, et c'est lui qui la lance quand on clique.

## À toi de jouer

Dans le programme de départ, les quatre fonctions sont justes. Ce sont les **trois dernières lignes** qui ont des parenthèses oubliées ou en trop. Exécute-le, observe ce qui ne va pas, puis corrige ces lignes pour obtenir :

```text
Bienvenue au spectacle !
Prix des places : 20
Clap clap !
Clap clap !
```
