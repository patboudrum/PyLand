import { useEffect, useId, useRef } from 'react'

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), [tabindex="0"]'

interface ModalProps {
  title: string
  /** Appelé quand l'élève appuie sur Échap. */
  onEscape: () => void
  /** Largeur de la boîte. */
  size?: 'small' | 'large'
  children: React.ReactNode
}

/**
 * Boîte de dialogue de PyLand : fond assombri, carte centrée, focus gardé à l'intérieur.
 * Tant qu'elle est ouverte, les raccourcis de l'application (F5, Ctrl+S...) ne s'appliquent pas :
 * les touches ne sortent pas de la boîte. À la fermeture, le focus revient où il était (l'éditeur).
 */
function Modal({ title, onEscape, size = 'small', children }: ModalProps): React.JSX.Element {
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const card = cardRef.current
    const first = card?.querySelector<HTMLElement>('[data-autofocus]') ?? card
    first?.focus()
    if (first instanceof HTMLInputElement) first.select()
    return () => {
      if (previous?.isConnected) previous.focus()
    }
  }, [])

  // Un bouton désactivé ou retiré fait perdre le focus : la boîte le reprend, sinon Échap et Tab
  // n'arriveraient plus jusqu'à elle.
  function onBlur(): void {
    setTimeout(() => {
      const card = cardRef.current
      if (card && !card.contains(document.activeElement)) card.focus()
    }, 0)
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      onEscape()
    } else if (event.key === 'Tab') {
      // Le focus tourne dans la boîte sans en sortir.
      const items = Array.from(cardRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  return (
    <div className="modal-backdrop">
      <div
        ref={cardRef}
        className={size === 'large' ? 'modal-card modal-card-large' : 'modal-card'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      >
        <h2 id={titleId} className="modal-title">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

export default Modal
