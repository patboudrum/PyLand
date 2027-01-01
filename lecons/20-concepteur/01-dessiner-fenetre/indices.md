# Indice 1

Commence par le dessin : un champ, un bouton, un texte. Clique sur chacun et donne-lui un nom clair, comme `prenom` ou `message`. Exécute une première fois : la fenêtre s'ouvre, même si le bouton ne fait encore rien.

# Indice 2

- Choisis le bouton, puis **Créer une fonction** dans ses réglages.
- Dans la fonction, lis le champ avec `.get()`, comme dans « Lire un champ de saisie ».
- Montre le résultat en changeant le texte avec `.configure(text=...)`, à la place du `print`.
- Les noms à utiliser sont ceux du réglage **Nom dans le code**.

# Indice 3

Un exemple proche, avec un autre sujet. Le champ s'appelle `ville`, et le texte `reponse` :

```python
def clic_bouton1():
    nom = ville.get()
    reponse.configure(text=f"Tu habites à {nom}")
```
