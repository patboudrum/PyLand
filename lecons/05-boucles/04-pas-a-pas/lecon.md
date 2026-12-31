Un programme peut se lancer **sans aucune erreur** et donner un résultat faux. Python ne dit rien : il a fait exactement ce qui est écrit. Pour comprendre, regarde ton programme avancer **une ligne à la fois**.

Clique sur **Pas à pas** (ou F10), à côté d'Exécuter. La première fois, la préparation peut prendre une minute. Ensuite :

- la ligne surlignée en jaune est celle qui **va** s'exécuter ;
- **Ligne suivante** (ou F10) l'exécute, puis s'arrête devant la suivante ;
- le panneau **Variables** montre ce que contient chaque variable ; celle qui vient de changer est en jaune ;
- **Continuer** va jusqu'à la fin sans s'arrêter à chaque ligne.

Le bouton **Passer la fonction** te servira plus tard, quand tu écriras tes propres fonctions.

Par exemple :

```python
score = 5
score = score + 2
print(score)
```

Quand la deuxième ligne est surlignée, `score` vaut encore 5. Clique sur **Ligne suivante** : `score` passe à 7.

Si une ligne contient `input`, réponds dans la console, comme d'habitude. Et pour modifier ton code, clique d'abord sur **Arrêter** : il est bloqué pendant le pas à pas.

## À toi de jouer

Tu mets 1 € dans une tirelire la première semaine, 2 € la deuxième, 3 € la troisième, et ainsi de suite. Le programme de départ doit afficher le total, mais **une erreur y a été glissée exprès** : à toi de la trouver. Pour 4 semaines, on attend 1 + 2 + 3 + 4 = **10**, et il affiche 4.

1. Lance-le avec **Pas à pas** et réponds 4.
2. Avance ligne par ligne en surveillant `total` : à quel moment perd-il l'argent déjà mis de côté ?
3. Clique sur **Arrêter**, corrige le programme, puis vérifie.
