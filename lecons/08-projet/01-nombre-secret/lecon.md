Bravo, tu connais maintenant de quoi écrire un vrai jeu ! Ce projet réunit presque tout ce que tu as vu : `input`, `int`, `if` / `elif` / `else`, `while` et les variables.

**Le jeu du nombre secret.** Le programme connaît un nombre secret (ici, `7`). L'utilisateur propose des nombres, et après chaque proposition le programme lui répond :

- `Trop petit` si la proposition est plus petite que le secret ;
- `Trop grand` si elle est plus grande ;
- et quand l'utilisateur trouve, le programme s'arrête avec un message qui commence par `Bravo` et qui annonce **le nombre d'essais** qu'il a fallu.

Voici ce que cela donne, avec des propositions 3, 10 puis 7 :

```
Quel est le nombre secret ? 3
Trop petit
Quel est le nombre secret ? 10
Trop grand
Quel est le nombre secret ? 7
Bravo ! Tu as trouvé en 3 essais.
```

Cette fois, pas de code à compléter : le départ ne contient que le secret et les grandes étapes, en commentaires. À toi de choisir comment les écrire ! Avance par petits morceaux et exécute ton programme souvent.

## À toi de jouer

Écris le jeu complet. PyLand le fera jouer plusieurs parties (tout juste du premier coup, ou après plusieurs erreurs) et vérifiera les messages, leur ordre, et le nombre d'essais annoncé.
