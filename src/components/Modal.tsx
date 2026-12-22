"use client";

import { useEffect, useRef } from "react";
import CropMarks from "./CropMarks";

/**
 * A panel over the page, in the cart drawer's vocabulary: a #333 tag and a
 * square × on top, crop marks on the corners, a light backdrop.
 *
 * It is a native <dialog> opened with showModal(), so the browser traps focus,
 * makes the rest of the page inert, closes on Escape and hands focus back to
 * the button that opened it. What it does not do is stop the page scrolling
 * behind it: body overflow handles the native scroll, and the data-modal-open
 * flag tells SmoothScroll (Lenis) to pause.
 */
export default function Modal({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Names the dialog and fills its tag. */
  label: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.setAttribute("data-modal-open", "");
    document.body.style.overflow = "hidden";
    return () => {
      root.removeAttribute("data-modal-open");
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      /* Fires for Escape as well as for our own close(). */
      onClose={onClose}
      /* The dialog box is exactly the panel, so a click that lands on the
         dialog element itself can only have landed on the backdrop. */
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100vw-40px)] max-w-[560px] overflow-visible bg-transparent p-0 text-ink backdrop:bg-black/20"
    >
      <div className="relative flex max-h-[calc(100dvh-40px)] flex-col bg-paper p-5">
        <CropMarks />

        <div className="flex items-center justify-between">
          <span className="rounded-[2px] bg-[#333] p-[10px] text-white">
            <span className="eyebrow">{label}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${label}`}
            className="grid h-7 w-7 place-items-center rounded-[2px] bg-[#333] leading-none text-white"
          >
            &times;
          </button>
        </div>

        {/* data-lenis-prevent: scrolling this panel is the browser's job. */}
        <div data-lenis-prevent className="hairline mt-5 min-h-0 flex-1 overflow-y-auto pt-5">
          {children}
        </div>
      </div>
    </dialog>
  );
}
