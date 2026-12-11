import { useEffect } from "react";

/**
 * Proteção de conteúdo: bloqueia menu de contexto, atalhos de DevTools,
 * cópia/seleção de texto e arraste de imagens — sem afetar campos de
 * formulário (inputs, textarea, chat), que continuam 100% funcionais.
 */
function isFormField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""]',
    ),
  );
}

export function CopyProtection() {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (isFormField(e.target)) return;
      e.preventDefault();
    };

    const onCopyCut = (e: ClipboardEvent) => {
      if (isFormField(e.target)) return;
      e.preventDefault();
    };

    const onSelectStart = (e: Event) => {
      if (isFormField(e.target)) return;
      e.preventDefault();
    };

    const onDragStart = (e: DragEvent) => {
      const el = e.target;
      if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      // F12 — DevTools
      if (e.key === "F12") {
        e.preventDefault();
        return;
      }

      if (mod && e.shiftKey) {
        // Ctrl+Shift+I / J / C / K — DevTools, console, inspector
        if (["i", "j", "c", "k"].includes(key)) {
          e.preventDefault();
          return;
        }
      }

      if (mod) {
        // Ctrl+U (view-source), Ctrl+S (salvar página), Ctrl+P (imprimir)
        if (["u", "s", "p"].includes(key)) {
          e.preventDefault();
          return;
        }
        // Ctrl+C fora de campos de formulário
        if (key === "c" && !isFormField(e.target)) {
          e.preventDefault();
          return;
        }
      }
    };

    // Desencoraja inspeção casual via console
    console.log(
      "%c⚠️ Conteúdo protegido",
      "color:#dc2626;font-size:18px;font-weight:bold;",
    );
    console.log(
      "%cEste site e seus conteúdos são protegidos. A cópia não autorizada é proibida.",
      "color:#525252;font-size:12px;",
    );

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("copy", onCopyCut);
    document.addEventListener("cut", onCopyCut);
    document.addEventListener("selectstart", onSelectStart);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("copy", onCopyCut);
      document.removeEventListener("cut", onCopyCut);
      document.removeEventListener("selectstart", onSelectStart);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
