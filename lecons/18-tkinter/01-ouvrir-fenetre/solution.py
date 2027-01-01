import tkinter as tk

fenetre = tk.Tk()
fenetre.title("Bienvenue")
fenetre.geometry("300x150")

bonjour = tk.Label(fenetre, text="Bonjour !")
bonjour.grid(row=0, column=0)

message = tk.Label(fenetre, text="Ma première fenêtre")
message.grid(row=1, column=0)

fenetre.mainloop()
