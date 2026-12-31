# Indice 1

Le fichier s'ouvre d'abord, puis une boucle le parcourt ligne par ligne. À chaque tour, deux choses à faire : afficher la ligne et compter un article de plus.

# Indice 2

Commence par `with open("courses.txt", encoding="utf-8") as fichier:`. Dans le bloc, écris `for ligne in fichier:`. Dans la boucle, donc décalé deux fois, affiche `ligne.strip()` et ajoute 1 à `nombre`. Le dernier `print` reste tout à gauche.

# Indice 3

Un exemple proche, avec un autre sujet (additionner les nombres d'un fichier) :

```python
total = 0
with open("points.txt", encoding="utf-8") as fichier:
    for ligne in fichier:
        print("Partie :", ligne.strip())
        total = total + int(ligne)
print("Total :", total)
```
