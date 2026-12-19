# Indice 1

Il faut poser une question à l'utilisateur et ranger sa réponse dans une variable. L'instruction qui pose la question s'appelle `input`.

# Indice 2

`nom = input("Question ? ")` pose la question et range la réponse dans la variable `nom`. Pour assembler la phrase avec cette variable, une f-string est pratique : `f"... {nom} ..."`.

# Indice 3

Un exemple proche, avec une autre question :

```python
animal = input("Quel est ton animal préféré ? ")
print(f"Tu aimes les {animal}s !")
```
