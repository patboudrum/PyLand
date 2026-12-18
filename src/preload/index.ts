import { contextBridge, ipcRenderer } from 'electron'
import type { PythonDetection } from '../shared/python'

// API exposée au renderer. Chaque fonctionnalité y ajoute ses fonctions.
const api = {
  /** Système d'exploitation (valeur de `process.platform`). */
  platform: process.platform,
  /** Cherche un Python 3 compatible sur l'ordinateur. */
  detectPython: (): Promise<PythonDetection> => ipcRenderer.invoke('python:detect')
}

export type PyLandApi = typeof api

contextBridge.exposeInMainWorld('api', api)
