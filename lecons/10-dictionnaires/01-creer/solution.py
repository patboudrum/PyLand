stock = {"pommes": 5, "poires": 2}

stock["kiwis"] = 8
stock["poires"] = 4

fruit = input("Quel fruit ? ")

if fruit in stock:
    print(stock[fruit])
else:
    print("Inconnu")
