import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ArrowLeft, X, ZoomIn, ZoomOut } from 'lucide-react';

const OpenImage = createContext(null);

// У просмотра тот же адрес, что у страницы. Все способы закрытия возвращают
// к одной и той же записи истории, поэтому просмотренные фото не копятся.
export function useImageDialog(kind) {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const dialog = useRef(null);
  const opener = useRef(null);
  const closing = useRef(false);
  const active = state?.imageViewer?.kind === kind ? state.imageViewer : null;

  function open(trigger, image) {
    opener.current = trigger;
    navigate({ pathname, search, hash }, {
      state: { ...state, imageViewer: { kind, ...image } },
      preventScrollReset: true,
    });
  }

  function close() {
    if (!active || closing.current) return;
    closing.current = true;
    navigate(-1);
  }

  useLayoutEffect(() => {
    if (!active) return;
    const panel = dialog.current;
    closing.current = false;
    if (typeof panel.showModal === 'function') panel.showModal();
    else {
      panel.setAttribute('open', '');
      panel.dataset.fallback = '';
      panel.querySelector('button')?.focus({ preventScroll: true });
    }
    return () => {
      if (panel.open && typeof panel.close === 'function') panel.close();
      else panel.removeAttribute('open');
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
    };
  }, [active]);

  const dialogProps = {
    ref: dialog,
    onCancel(event) { event.preventDefault(); close(); },
    onKeyDown(event) {
      if (event.key === 'Escape' && !event.currentTarget.showModal) close();
    },
    onClick(event) { if (event.target === event.currentTarget) close(); },
  };
  return { active, open, close, dialogProps };
}

export function ImageLink({ href, children, back, label, isDocument = false }) {
  const open = useContext(OpenImage);
  function show(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const trigger = event.currentTarget;
    const thumbnail = trigger.querySelector('img');
    open(trigger, {
      href, label, back, isDocument, alt: thumbnail?.alt || label,
      width: thumbnail?.getAttribute('width'), height: thumbnail?.getAttribute('height'),
    });
  }
  return <a className="sr-image-link" href={href} aria-haspopup="dialog" onClick={show}>{children}</a>;
}

function Picture({ image, close }) {
  const [zoomed, setZoomed] = useState(false);
  return <>
    <div className="sr-project-viewer__tools">
      <button type="button" onClick={close}><ArrowLeft size={18} aria-hidden="true" />{image.back}</button>
      {image.isDocument && <button type="button" onClick={() => setZoomed(!zoomed)}>
        {zoomed ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />}
        {zoomed ? 'Уменьшить' : 'Увеличить'}
      </button>}
      <button type="button" aria-label={image.isDocument ? 'Закрыть документ' : 'Закрыть фотографию'} onClick={close}>
        <X size={24} aria-hidden="true" />
      </button>
    </div>
    <div className="sr-project-viewer__sheet" data-zoomed={zoomed || undefined} tabIndex={zoomed ? 0 : undefined}>
      <img src={image.href} alt={image.alt} width={image.width} height={image.height} />
    </div>
  </>;
}

export function ImageViewerProvider({ children }) {
  const { active, open, close, dialogProps } = useImageDialog('photo');
  return <OpenImage.Provider value={open}>
    {children}
    {active && <dialog {...dialogProps} className="sr-project-viewer" aria-label={active.label || active.alt || 'Просмотр изображения'}>
      <Picture image={active} close={close} />
    </dialog>}
  </OpenImage.Provider>;
}
