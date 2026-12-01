// Reference markers on topic pages: hover (after the site's wait) or tap a marker to see
// where in the source a section comes from, with a link to it. One pop-up at a time; it
// stays on screen, and closes on Escape, a tap elsewhere, a second tap, or the pointer
// leaving when hover opened it. Without this script a marker is a link to its Sources entry.

const HOVER_DELAY_MS = 100;
const LEAVE_GRACE_MS = 150;
const EDGE = 8;

export function initRefs(root: HTMLElement): void {
  const markers = [...root.querySelectorAll<HTMLElement>('[data-ref]')];
  let open: { ref: HTMLElement; byHover: boolean } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const parts = (ref: HTMLElement) => ({
    mark: ref.querySelector<HTMLAnchorElement>('.ref-mark')!,
    pop: ref.querySelector<HTMLElement>('.ref-pop')!,
  });

  function place(pop: HTMLElement) {
    pop.style.left = '0px';
    const box = pop.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    let shift = 0;
    if (box.right > width - EDGE) shift = width - EDGE - box.right;
    if (box.left + shift < EDGE) shift = EDGE - box.left;
    pop.style.left = `${shift}px`;
  }

  function close(returnFocus = false) {
    clearTimeout(timer);
    if (!open) return;
    const { mark, pop } = parts(open.ref);
    pop.hidden = true;
    pop.classList.remove('is-open');
    mark.setAttribute('aria-expanded', 'false');
    if (returnFocus) mark.focus();
    open = null;
  }

  function show(ref: HTMLElement, byHover: boolean) {
    if (open?.ref === ref) {
      if (!byHover) open.byHover = false;
      return;
    }
    close();
    const { mark, pop } = parts(ref);
    pop.hidden = false;
    place(pop);
    // The next frame lets the pop-up ease in from its hidden state.
    requestAnimationFrame(() => pop.classList.add('is-open'));
    mark.setAttribute('aria-expanded', 'true');
    open = { ref, byHover };
  }

  markers.forEach((ref, i) => {
    const { mark, pop } = parts(ref);
    pop.id = `ref-pop-${i + 1}`;
    mark.setAttribute('aria-controls', pop.id);
    mark.setAttribute('aria-expanded', 'false');
    mark.setAttribute('role', 'button');
    mark.addEventListener('click', (e) => {
      e.preventDefault();
      if (open?.ref === ref && !open.byHover) close();
      else show(ref, false);
    });
    ref.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      timer = setTimeout(() => show(ref, true), HOVER_DELAY_MS);
    });
    ref.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      // A moment's grace, so a pointer crossing to the pop-up doesn't close it.
      if (open?.ref === ref && open.byHover) timer = setTimeout(() => open?.ref === ref && open.byHover && close(), LEAVE_GRACE_MS);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) close(true);
  });
  document.addEventListener('pointerdown', (e) => {
    if (open && !open.ref.contains(e.target as Node)) close();
  });
  window.addEventListener('resize', () => close());
}
