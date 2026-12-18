import { contextBridge } from 'electron'

// API exposée au renderer. Vide pour l'instant : chaque fonctionnalité
// (détection de Python, fichiers, exécution...) y ajoutera ses fonctions.
const api = {}

contextBridge.exposeInMainWorld('api', api)
