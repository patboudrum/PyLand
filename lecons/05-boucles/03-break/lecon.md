Parfois, on ne sait qu'**au milieu** de la boucle s'il faut s'arrêter : par exemple, après avoir lu la réponse de l'utilisateur. Le mot `break` (« casser ») fait sortir de la boucle **tout de suite** :

```python
while True:
    reponse = input("On continue ? ")
    if reponse == "non":
        break
    print("D'accord, encore un tour !")
print("Au revoir")
```

`True` veut dire « vrai » : `while True:` répète donc sans fin... sauf si le programme rencontre un `break`. Quand tu réponds `non`, Python quitte la boucle sans exécuter les lignes qui restent dedans, et continue avec la première ligne non décalée : il affiche `Au revoir`.

Compare avec la leçon précédente : ici, la question n'est écrite qu'**une seule fois**.

Attention : un `while True:` sans `break` ne s'arrête jamais. Si cela t'arrive, clique sur **Arrêter**. `break` fonctionne aussi dans une boucle `for`.

## À toi de jouer

Écris un programme qui demande un mot de passe jusqu'à ce que l'utilisateur tape le bon, `python` :

- à chaque mauvaise réponse, il affiche `Mauvais mot de passe` et redemande ;
- à la bonne réponse, il sort de la boucle avec `break` et affiche `Accès autorisé`.

Avec les réponses `chat`, `1234` puis `python`, il affiche donc deux fois `Mauvais mot de passe`, puis `Accès autorisé`.
