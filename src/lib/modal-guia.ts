/**
 * modal-guia.ts — Cableado compartido de los modales de guía (<dialog> nativo).
 * Lo usan el índice de experimentos y el home de granja: abrir con
 * `data-modal-open="id-del-dialog"`, cerrar con `data-modal-close`, clic en el
 * fondo o Escape (nativo). Al cerrar, el foco vuelve a la tarjeta que abrió.
 */

export function initModalGuia() {
  document.querySelectorAll('[data-modal-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(
        (btn as HTMLElement).dataset.modalOpen || '',
      ) as HTMLDialogElement | null;
      if (!dlg) return;
      const opener = btn as HTMLElement;
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
      dlg.querySelector<HTMLElement>('[data-modal-close]')?.focus();
      dlg.addEventListener('close', () => opener.focus(), { once: true });
    });
  });
  document.querySelectorAll('dialog.guia-modal').forEach((d) => {
    const dlg = d as HTMLDialogElement;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.querySelectorAll('[data-modal-close]').forEach((c) =>
      c.addEventListener('click', () => dlg.close()),
    );
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initModalGuia);
} else {
  initModalGuia();
}
