import { useEffect, useState } from "react";
const popupImage = { url: "/media/popup-natal-desconto-v2.png" };

const STORAGE_KEY = "promo_popup_natal_v4";
const DELAY_MS = 3000;

export function PromoPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(STORAGE_KEY)) return;
    const t = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, "seen");
    } catch {}
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-300"
      onClick={close}
    >
      <div
        className="relative w-full max-w-[420px] animate-in zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={popupImage.url}
          width={1184}
          height={1328}
          alt="Seu presente de boas-vindas chegou! 5% OFF na primeira compra. Use o cupom BEMVINDO."
          className="block w-full drop-shadow-2xl"
        />
        {/* X da arte */}
        <button
          onClick={close}
          aria-label="Fechar"
          className="absolute cursor-pointer rounded-full"
          style={{ left: "88%", top: "0.5%", width: "12%", height: "10.5%" }}
        />
        {/* Botão "Quero meu desconto" da arte */}
        <button
          onClick={close}
          aria-label="Aproveitar"
          className="absolute cursor-pointer rounded-full"
          style={{ left: "18.5%", right: "18.5%", top: "82.5%", bottom: "7.5%" }}
        />
      </div>
    </div>
  );
}
