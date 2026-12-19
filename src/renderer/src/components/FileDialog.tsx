import { useCallback, useEffect, useRef, useState } from 'react'
import {
  checkFileName,
  moveSelection,
  nameWithPyExtension,
  type FileDialogRequest,
  type FolderAction,
  type FolderEntry,
  type FolderView
} from '../../../shared/fileDialog'
import Modal from './Modal'

export interface FileDialogViewProps {
  request: FileDialogRequest
  /** `null` pendant la première lecture du dossier. */
  view: FolderView | null
  /** Nom de l'élément sélectionné dans la liste. */
  selected: string | null
  /** Nom tapé (enregistrement). */
  name: string
  /** Message à montrer (nom refusé, dossier illisible...). */
  problem: string | null
  /** Le fichier existe déjà : demander s'il faut le remplacer. */
  confirmReplace: boolean
  busy: boolean
  onSelect: (entry: FolderEntry) => void
  onActivate: (entry: FolderEntry) => void
  onMoveSelection: (delta: 1 | -1) => void
  onGo: (action: FolderAction) => void
  onNameChange: (name: string) => void
  onConfirm: () => void
  onReplace: () => void
  onKeepEditing: () => void
  onCancel: () => void
}

/** Ce que fait le bouton principal : ouvrir (ou entrer dans le dossier choisi) / enregistrer. */
function primaryLabel(request: FileDialogRequest): string {
  return request.mode === 'ouvrir' ? 'Ouvrir' : 'Enregistrer'
}

/** La boîte « Ouvrir / Enregistrer », sans état (testée par rendu statique). */
export function FileDialogView(props: FileDialogViewProps): React.JSX.Element {
  const { request, view, selected, name, problem, confirmReplace, busy } = props
  const saving = request.mode === 'enregistrer'
  const title = saving ? 'Enregistrer le programme' : 'Ouvrir un programme'
  const entries = view?.entries ?? []
  const selectedEntry = entries.find((e) => e.name === selected) ?? null
  const nameProblem = saving && name.trim() !== '' ? checkFileName(name) : null
  const canConfirm = saving ? name.trim() !== '' && nameProblem === null : selectedEntry !== null
  const shownProblem = nameProblem ?? problem

  // Quand l'élève renonce à remplacer un fichier, il retrouve le champ de nom pour le corriger.
  const nameInput = useRef<HTMLInputElement>(null)
  const wasReplacing = useRef(false)
  useEffect(() => {
    if (wasReplacing.current && !confirmReplace) nameInput.current?.focus()
    wasReplacing.current = confirmReplace
  }, [confirmReplace])

  function onListKeyDown(event: React.KeyboardEvent<HTMLUListElement>): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      props.onMoveSelection(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter' && selectedEntry) {
      event.preventDefault()
      props.onActivate(selectedEntry)
    } else if (event.key === 'Backspace' && view?.canGoUp) {
      event.preventDefault()
      props.onGo({ kind: 'up' })
    }
  }

  return (
    <Modal
      title={title}
      size="large"
      onEscape={confirmReplace ? props.onKeepEditing : props.onCancel}
    >
      <div className="file-dialog">
        <nav className="file-places" aria-label="Raccourcis">
          {view?.places.map((place) => (
            <button
              key={place.id}
              type="button"
              className="file-place"
              disabled={busy}
              onClick={() => props.onGo({ kind: 'place', id: place.id })}
            >
              {place.label}
            </button>
          ))}
        </nav>
        <div className="file-browser">
          <div className="file-path-row">
            <button
              type="button"
              className="file-up"
              disabled={busy || !view?.canGoUp}
              title="Dossier parent"
              aria-label="Dossier parent"
              onClick={() => props.onGo({ kind: 'up' })}
            >
              ↑&#xFE0E;
            </button>
            <span className="file-path" title={view?.path}>
              {view?.path ?? 'Lecture du dossier…'}
            </span>
          </div>
          <ul
            className="file-list"
            role="listbox"
            aria-label="Dossiers et programmes"
            tabIndex={0}
            data-autofocus={saving ? undefined : ''}
            aria-activedescendant={selectedEntry ? optionId(selectedEntry) : undefined}
            onKeyDown={onListKeyDown}
          >
            {entries.map((entry) => (
              <li
                key={`${entry.kind}:${entry.name}`}
                id={optionId(entry)}
                role="option"
                aria-selected={entry.name === selected}
                className={
                  entry.name === selected ? 'file-entry file-entry-selected' : 'file-entry'
                }
                ref={(element) => {
                  if (entry.name === selected) element?.scrollIntoView?.({ block: 'nearest' })
                }}
                onClick={() => props.onSelect(entry)}
                onDoubleClick={() => props.onActivate(entry)}
              >
                <span className="file-entry-icon" aria-hidden="true">
                  {entry.kind === 'dossier' ? '📁' : '📄'}
                </span>
                <span className="file-entry-name">{entry.name}</span>
              </li>
            ))}
            {view && entries.length === 0 && (
              <li className="file-empty" role="presentation">
                Aucun dossier ni programme Python ici.
              </li>
            )}
          </ul>
          {view?.truncated && (
            <p className="file-note">
              Ce dossier est très grand : seuls les premiers éléments sont affichés.
            </p>
          )}
        </div>
      </div>

      {saving && (
        <label className="file-name-row">
          <span>Nom du fichier</span>
          <input
            ref={nameInput}
            type="text"
            className="file-name-input"
            value={name}
            data-autofocus
            spellCheck={false}
            autoComplete="off"
            disabled={confirmReplace}
            onChange={(event) => props.onNameChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && canConfirm && !busy) {
                event.preventDefault()
                props.onConfirm()
              }
            }}
          />
        </label>
      )}
      {saving &&
        !shownProblem &&
        !confirmReplace &&
        name.trim() !== '' &&
        nameWithPyExtension(name) !== name.trim() && (
          <p className="file-note">
            Sera enregistré sous : <strong>{nameWithPyExtension(name)}</strong>
          </p>
        )}
      {shownProblem && !confirmReplace && (
        <p className="file-problem" role="alert">
          {shownProblem}
        </p>
      )}

      {confirmReplace ? (
        <div className="file-replace" role="alertdialog" aria-label="Remplacer le fichier">
          <p className="modal-text">
            « {nameWithPyExtension(name)} » existe déjà dans ce dossier. Le remplacer ? L’ancien
            contenu sera perdu.
          </p>
          <div className="modal-buttons">
            <button type="button" className="modal-button" autoFocus onClick={props.onKeepEditing}>
              Choisir un autre nom
            </button>
            <button
              type="button"
              className="modal-button modal-button-primary"
              disabled={busy}
              onClick={props.onReplace}
            >
              Remplacer
            </button>
          </div>
        </div>
      ) : (
        <div className="modal-buttons">
          <button type="button" className="modal-button" onClick={props.onCancel}>
            Annuler
          </button>
          <button
            type="button"
            className="modal-button modal-button-primary"
            disabled={!canConfirm || busy}
            onClick={props.onConfirm}
          >
            {primaryLabel(request)}
          </button>
        </div>
      )}
    </Modal>
  )
}

function optionId(entry: FolderEntry): string {
  return `file-entry-${entry.kind}-${encodeURIComponent(entry.name).replace(/%/g, '_')}`
}

/**
 * Boîte « Ouvrir / Enregistrer » de PyLand. Le processus principal la déclenche (`file-dialog:open`)
 * quand l'élève ouvre ou enregistre ; elle lui répond par le nom choisi, jamais par un chemin.
 */
function FileDialog(): React.JSX.Element | null {
  const [request, setRequest] = useState<FileDialogRequest | null>(null)
  const [view, setView] = useState<FolderView | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [confirmReplace, setConfirmReplace] = useState(false)
  const [busy, setBusy] = useState(false)
  // Numéro de la boîte ouverte : une réponse qui arrive après sa fermeture est écartée.
  const generation = useRef(0)

  useEffect(
    () =>
      window.api.onFileDialogOpen((next) => {
        const mine = ++generation.current
        setRequest(next)
        setView(null)
        setSelected(null)
        setName(next.initialName)
        setProblem(null)
        setConfirmReplace(false)
        setBusy(false)
        void window.api.fileDialogView().then((first) => {
          if (generation.current === mine && first) setView(first)
        })
      }),
    []
  )

  const close = useCallback((): void => {
    generation.current++
    setRequest(null)
    setView(null)
  }, [])

  const cancel = useCallback((): void => {
    void window.api.fileDialogCancel()
    close()
  }, [close])

  const go = useCallback(async (action: FolderAction): Promise<void> => {
    const mine = generation.current
    setBusy(true)
    try {
      const next = await window.api.fileDialogNavigate(action)
      if (generation.current !== mine || !next) return
      setView(next)
      setSelected(null)
      setProblem(next.error ?? null)
    } finally {
      if (generation.current === mine) setBusy(false)
    }
  }, [])

  const confirm = useCallback(
    async (fileName: string, overwrite: boolean): Promise<void> => {
      const mine = generation.current
      setBusy(true)
      try {
        const result = await window.api.fileDialogConfirm(fileName, overwrite)
        if (generation.current !== mine) return
        if (result.ok) {
          close()
        } else if (result.reason === 'existe') {
          setConfirmReplace(true)
        } else {
          setProblem(result.message)
        }
      } finally {
        if (generation.current === mine) setBusy(false)
      }
    },
    [close]
  )

  if (!request) return null

  const entries = view?.entries ?? []
  const saving = request.mode === 'enregistrer'

  return (
    <FileDialogView
      request={request}
      view={view}
      selected={selected}
      name={name}
      problem={problem}
      confirmReplace={confirmReplace}
      busy={busy}
      onSelect={(entry) => {
        setSelected(entry.name)
        setProblem(null)
        if (saving && entry.kind === 'fichier') setName(entry.name)
      }}
      onActivate={(entry) => {
        if (busy) return
        if (entry.kind === 'dossier') void go({ kind: 'enter', name: entry.name })
        else void confirm(entry.name, false).then(() => undefined)
      }}
      onMoveSelection={(delta) => {
        const next = moveSelection(entries, selected, delta)
        setSelected(next)
        const entry = entries.find((e) => e.name === next)
        if (saving && entry?.kind === 'fichier') setName(entry.name)
      }}
      onGo={(action) => void go(action)}
      onNameChange={(value) => {
        setName(value)
        setProblem(null)
      }}
      onConfirm={() => {
        if (saving) {
          void confirm(name, false)
          return
        }
        const entry = entries.find((e) => e.name === selected)
        if (!entry) return
        if (entry.kind === 'dossier') void go({ kind: 'enter', name: entry.name })
        else void confirm(entry.name, false)
      }}
      onReplace={() => void confirm(name, true)}
      onKeepEditing={() => setConfirmReplace(false)}
      onCancel={cancel}
    />
  )
}

export default FileDialog
