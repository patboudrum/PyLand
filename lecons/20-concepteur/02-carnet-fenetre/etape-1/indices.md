# Indice 1

Ne cherche pas la disposition parfaite : une case par élément suffit, et tu pourras tout déplacer plus tard, sans changer tes fonctions.

# Indice 2

- Mets les deux champs sur la première ligne, dans les colonnes 0 et 1.
- Les trois boutons tiennent bien ensemble dans un **Cadre** : place le cadre dans la fenêtre, puis glisse les boutons dedans.
- Les deux textes vont en dessous, l'un sous l'autre.
- Un élément peut prendre deux colonnes : c'est le réglage **Colonnes occupées**.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin). Voici ce que le concepteur écrit pour un champ sur la première ligne, et un bouton dans un cadre qui prend deux colonnes :

```python
champ_article = ctk.CTkEntry(fenetre, placeholder_text="Article")
champ_article.grid(row=0, column=0, padx=10, pady=10)

boutons = ctk.CTkFrame(fenetre)
boutons.grid(row=1, column=0, columnspan=2, padx=10, pady=10)

bouton_vendre = ctk.CTkButton(boutons, text="Vendre")
bouton_vendre.grid(row=0, column=0, padx=10, pady=10)
```
