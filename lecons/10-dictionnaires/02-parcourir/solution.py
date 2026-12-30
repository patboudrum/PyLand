panier = {"pain": 2, "lait": 1, "fromage": 6}

for article, prix in panier.items():
    print(f"{article} : {prix}")
print(f"Total : {sum(panier.values())}")
