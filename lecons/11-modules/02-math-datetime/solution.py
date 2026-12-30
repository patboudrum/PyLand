import math
from datetime import date

surface = float(input("Surface à peindre, en m² ? "))

pots = math.ceil(surface / 10)
print(pots)

depart = date(2026, 12, 20)
retour = date(2027, 1, 3)
duree = retour - depart
print(duree.days)
