import { contextBridge, ipcRenderer } from 'electron'
import type { ErrorExplainResult } from '../shared/errorExplain'
import type {
  FileDialogConfirmResult,
  FileDialogRequest,
  FolderAction,
  FolderView
} from '../shared/fileDialog'
import type { FileOpenResult, FileSaveResult } from '../shared/files'
import type {
  CompletionDetail,
  CompletionQuery,
  CompletionSuggestion,
  HoverInfo,
  SignatureHelpInfo
} from '../shared/language'
import type {
  HintResult,
  LessonCatalog,
  LessonFolderActionResult,
  LessonGetResult,
  SolutionResult
} from '../shared/lessons'
import type { PythonDetection } from '../shared/python'
import type { PytestEnvResult } from '../shared/pytestEnv'
import type { RunExitEvent, RunOutputEvent, RunStartResult } from '../shared/run'
import type { StepPauseEvent } from '../shared/stepper'
import type { AppMode } from '../shared/mode'
import type { ProgressSnapshot } from '../shared/progress'
import type { VerifyStartResult } from '../shared/verify'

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
  /** Prépare l'environnement de la correction automatique (pytest) ; le crée au premier besoin. */
  ensurePytestEnv: (): Promise<PytestEnvResult> => ipcRenderer.invoke('pytest:ensure'),
  /**
   * Lance le code dans un processus Python séparé. `lessonId` : leçon dont le dossier durable sert
   * de dossier courant, si elle en a un (`null` : aucune).
   */
  runCode: (code: string, lessonId: string | null): Promise<RunStartResult> =>
    ipcRenderer.invoke('python:run', code, lessonId),
  /** Comme `runCode`, mais pas à pas : le programme s'arrête devant chaque ligne (`onRunPause`). */
  runCodeStepByStep: (
    code: string,
    lessonId: string | null,
    breakpoints: number[]
  ): Promise<RunStartResult> => ipcRenderer.invoke('python:run-steps', code, lessonId, breakpoints),
  /** Pas à pas : remplace les points d'arrêt du programme en cours. */
  setBreakpoints: (lines: number[]): Promise<void> =>
    ipcRenderer.invoke('python:set-breakpoints', lines),
  /** Pas à pas : exécute la ligne. false si le programme n'est pas en pause. */
  stepCode: (): Promise<boolean> => ipcRenderer.invoke('python:step'),
  /** Pas à pas : exécute la ligne sans entrer dans les fonctions qu'elle appelle. */
  stepOverCode: (): Promise<boolean> => ipcRenderer.invoke('python:step-over'),
  /** Pas à pas : continue jusqu'au prochain point d'arrêt, ou jusqu'au bout. */
  resumeCode: (): Promise<boolean> => ipcRenderer.invoke('python:resume'),
  /** Envoie du texte à l'entrée du programme en cours (réponse à `input()`). */
  sendInput: (text: string): Promise<boolean> => ipcRenderer.invoke('python:input', text),
  /** Arrête le programme en cours (et ses sous-processus). */
  stopCode: (): Promise<void> => ipcRenderer.invoke('python:stop'),
  /** Ouvre un fichier choisi par l'élève (boîte « Ouvrir » de PyLand). */
  openFile: (): Promise<FileOpenResult> => ipcRenderer.invoke('file:open'),
  /** Enregistre le code dans le fichier courant (demande un emplacement s'il n'y en a pas). */
  saveFile: (content: string): Promise<FileSaveResult> => ipcRenderer.invoke('file:save', content),
  /** Enregistre sous un nouveau nom (demande toujours l'emplacement). */
  saveFileAs: (content: string): Promise<FileSaveResult> =>
    ipcRenderer.invoke('file:save-as', content),
  /** Repart d'un document sans nom (le fichier courant est oublié). */
  newFile: (): Promise<void> => ipcRenderer.invoke('file:new'),
  /** Le processus principal demande d'afficher la boîte « Ouvrir / Enregistrer ». */
  onFileDialogOpen: (callback: (request: FileDialogRequest) => void) =>
    subscribe<FileDialogRequest>('file-dialog:open', callback),
  /** Contenu du dossier affiché dans la boîte (`null` : aucune boîte ouverte). */
  fileDialogView: (): Promise<FolderView | null> => ipcRenderer.invoke('file-dialog:view'),
  /** Entrer dans un dossier, remonter, ou aller à un raccourci : jamais de chemin. */
  fileDialogNavigate: (action: FolderAction): Promise<FolderView | null> =>
    ipcRenderer.invoke('file-dialog:navigate', action),
  /** Valide le nom choisi (`overwrite` : l'élève a accepté de remplacer un fichier existant). */
  fileDialogConfirm: (name: string, overwrite: boolean): Promise<FileDialogConfirmResult> =>
    ipcRenderer.invoke('file-dialog:confirm', name, overwrite),
  /** L'élève ferme la boîte sans choisir. */
  fileDialogCancel: (): Promise<void> => ipcRenderer.invoke('file-dialog:cancel'),
  /** Indique si le document a des modifications non enregistrées. */
  setDirty: (dirty: boolean): Promise<void> => ipcRenderer.invoke('window:set-dirty', dirty),
  /** L'élève a réglé la question : fermer la fenêtre. */
  confirmClose: (): Promise<void> => ipcRenderer.invoke('window:close-confirmed'),
  /** La fenêtre est en cours de fermeture alors que le document est modifié. */
  onCloseRequested: (callback: () => void) => subscribe<void>('window:close-requested', callback),
  /** Suggestions d'autocomplétion à la position du curseur (Pyright). */
  complete: (query: CompletionQuery): Promise<CompletionSuggestion[]> =>
    ipcRenderer.invoke('lang:complete', query),
  /** Type et explication d'une suggestion de la dernière liste reçue. */
  resolveCompletion: (id: number): Promise<CompletionDetail | null> =>
    ipcRenderer.invoke('lang:resolve', id),
  /** Infobulle du nom situé à la position donnée. */
  hover: (query: CompletionQuery): Promise<HoverInfo | null> =>
    ipcRenderer.invoke('lang:hover', query),
  /** Paramètres de la fonction dont on saisit les arguments. */
  signatureHelp: (query: CompletionQuery): Promise<SignatureHelpInfo | null> =>
    ipcRenderer.invoke('lang:signature', query),
  /** Chapitres et leçons disponibles, et problèmes rencontrés dans le dossier des leçons. */
  listLessons: (): Promise<LessonCatalog> => ipcRenderer.invoke('lessons:list'),
  /** Une leçon (texte, code de départ, critères), par identifiant. */
  getLesson: (id: string): Promise<LessonGetResult> => ipcRenderer.invoke('lessons:get', id),
  /** Montre le dossier de la leçon dans l'explorateur de fichiers (créé s'il manque). */
  openLessonFolder: (id: string): Promise<LessonFolderActionResult> =>
    ipcRenderer.invoke('lessons:open-folder', id),
  /** Remet les fichiers fournis avec la leçon dans leur état d'origine. */
  restoreLessonFiles: (id: string): Promise<LessonFolderActionResult> =>
    ipcRenderer.invoke('lessons:restore-files', id),
  /** Progression enregistrée (leçons réussies, indices ouverts, dernière leçon) : lecture seule. */
  getProgress: (): Promise<ProgressSnapshot> => ipcRenderer.invoke('progress:get'),
  /** Dit que la leçon est maintenant ouverte dans l'éditeur (pour la retrouver au prochain lancement). */
  markLessonOpened: (id: string): Promise<void> => ipcRenderer.invoke('progress:lesson-opened', id),
  /** Mémorise le mode choisi (Apprendre / Créer) pour le prochain lancement. */
  setMode: (mode: AppMode): Promise<void> => ipcRenderer.invoke('progress:set-mode', mode),
  /** Brouillon du code de l'élève pour une leçon (`null` : aucun). */
  getDraft: (id: string): Promise<string | null> => ipcRenderer.invoke('progress:get-draft', id),
  /** Enregistre le brouillon d'une leçon (refusé s'il est trop long : renvoie false). */
  saveDraft: (id: string, code: string): Promise<boolean> =>
    ipcRenderer.invoke('progress:save-draft', id, code),
  /** Supprime le brouillon d'une leçon. */
  clearDraft: (id: string): Promise<void> => ipcRenderer.invoke('progress:clear-draft', id),
  /** Efface la progression de toutes les leçons. false : rien n'a été effacé. */
  resetProgress: (): Promise<boolean> => ipcRenderer.invoke('progress:reset'),
  /** Un indice (1 à 3) de la leçon, ou de l'étape `stage` d'un projet, lu seulement à la demande de l'élève. */
  getHint: (id: string, number: number, stage: number | null): Promise<HintResult> =>
    ipcRenderer.invoke('lessons:hint', id, number, stage),
  /** La solution de la leçon (ou d'une étape), en dernier recours. */
  getSolution: (id: string, stage: number | null): Promise<SolutionResult> =>
    ipcRenderer.invoke('lessons:solution', id, stage),
  /** Vérifie le code avec les tests de la leçon : état de chaque critère (réussi, échoué avec message, non exécuté). */
  verifyLesson: (id: string, code: string): Promise<VerifyStartResult> =>
    ipcRenderer.invoke('lessons:verify', id, code),
  /** Annule la vérification en cours. */
  cancelVerification: (): Promise<void> => ipcRenderer.invoke('lessons:verify-cancel'),
  /** Explication en français de la dernière erreur Python trouvée dans ce texte d'erreur, avec la leçon à revoir (`lessonId` : leçon ouverte). */
  explainError: (stderr: string, lessonId: string | null): Promise<ErrorExplainResult> =>
    ipcRenderer.invoke('errors:explain', stderr, lessonId),
  onRunOutput: (callback: (event: RunOutputEvent) => void) =>
    subscribe<RunOutputEvent>('python:output', callback),
  onRunPause: (callback: (event: StepPauseEvent) => void) =>
    subscribe<StepPauseEvent>('python:pause', callback),
  onRunExit: (callback: (event: RunExitEvent) => void) =>
    subscribe<RunExitEvent>('python:exit', callback)
}

export type PyLandApi = typeof api

contextBridge.exposeInMainWorld('api', api)
