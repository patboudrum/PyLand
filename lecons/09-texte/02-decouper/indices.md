# Indice 1

Commence par découper la phrase, et range la liste de mots dans une variable : elle sert deux fois, pour compter et pour recoller. La première lettre, elle, se prend directement dans la phrase.

# Indice 2

`mots = phrase.split()` donne la liste. `len(mots)` compte les mots, alors que `len(phrase)` compterait les caractères. La première lettre est à l'indice 0 de `phrase`. Pour recoller, écris le tiret entre guillemets, un point, puis `join(mots)`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
courses = "pain lait oeufs"
articles = courses.split()
print(len(articles), "articles")
print(courses[-1])
print(", ".join(articles))
```
