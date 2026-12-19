import { contextBridge, ipcRenderer } from 'electron'
import type { FileOpenResult, FileSaveResult } from '../shared/files'
import type { PythonDetection } from '../shared/python'
import type { RunExitEvent, RunOutputEvent, RunStartResult } from '../shared/run'

/** Écoute un canal du processus principal. Renvoie la fonction qui arrête l'écoute. */
function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

// API exposée au renderer. Chaque fonctionnalité y ajoute ses fonctions.
const api = {
  /** Système d'exploitation (valeur de `process.platform`). */
  platform: process.platform,
  /** Cherche un Python 3 compatible sur l'ordinateur. */
  detectPython: (): Promise<PythonDetection> => ipcRenderer.invoke('python:detect'),
  /** Lance le code dans un processus Python séparé. */
  runCode: (code: string): Promise<RunStartResult> => ipcRenderer.invoke('python:run', code),
  /** Envoie du texte à l'entrée du programme en cours (réponse à `input()`). */
  sendInput: (text: string): Promise<boolean> => ipcRenderer.invoke('python:input', text),
  /** Arrête le programme en cours (et ses sous-processus). */
  stopCode: (): Promise<void> => ipcRenderer.invoke('python:stop'),
  /** Ouvre un fichier choisi par l'élève (boîte de dialogue du système). */
  openFile: (): Promise<FileOpenResult> => ipcRenderer.invoke('file:open'),
  /** Enregistre le code dans le fichier courant (demande un emplacement s'il n'y en a pas). */
  saveFile: (content: string): Promise<FileSaveResult> => ipcRenderer.invoke('file:save', content),
  onRunOutput: (callback: (event: RunOutputEvent) => void) =>
    subscribe<RunOutputEvent>('python:output', callback),
  onRunExit: (callback: (event: RunExitEvent) => void) =>
    subscribe<RunExitEvent>('python:exit', callback)
}

export type PyLandApi = typeof api

contextBridge.exposeInMainWorld('api', api)
