Tu te souviens du jeu du nombre secret ? Il avait un défaut : le secret était écrit dans le programme, donc tu le connaissais déjà. Avec `random`, l'ordinateur le choisit tout seul, et tu peux enfin jouer pour de vrai !

**Les règles.** Au début de la partie, le programme tire un nombre secret de `1` à `100`. L'utilisateur propose des nombres, et après chaque proposition le programme lui répond :

- `Trop petit` si la proposition est plus petite que le secret ;
- `Trop grand` si elle est plus grande ;
- et quand l'utilisateur trouve, le programme s'arrête avec un message qui commence par `Bravo` et qui annonce **le nombre d'essais**.

Voici une partie où le secret tiré est `42` :

```text
Ton nombre, de 1 à 100 ? 50
Trop grand
Ton nombre, de 1 à 100 ? 25
Trop petit
Ton nombre, de 1 à 100 ? 42
Bravo ! Tu as trouvé en 3 essais.
```

**Attention à l'endroit du tirage.** Le secret se tire **une seule fois**, avant la boucle. Si tu le tires dans la boucle, il change à chaque essai, et le jeu devient impossible.

Pendant que tu mets ton programme au point, tu peux ajouter `print(secret)` pour connaître la réponse. Retire cette ligne avant de vérifier !

## À toi de jouer

Écris le jeu complet. Tu peux repartir de ton premier jeu, de mémoire : seul le début change vraiment.

Pour la vérification, PyLand choisira lui-même les nombres tirés et fera jouer plusieurs parties.
