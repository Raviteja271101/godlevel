"use client";

import ScrambleText from "./ScrambleText";
import { useLevelsDialogs } from "./LevelsDialogs";

/** The red call to action, built like the contact form's send button. */
export function RegisterButton({ label = "Register now" }: { label?: string }) {
  const { openRegister } = useLevelsDialogs();
  return (
    <button
      type="button"
      onClick={openRegister}
      aria-haspopup="dialog"
      className="arrow-link rounded-[2px] bg-bubble px-5 py-[13.3px] text-white"
    >
      <ScrambleText text={label} />
    </button>
  );
}

/** The grey tag button that opens "How levels work". */
export function InfoButton() {
  const { openInfo } = useLevelsDialogs();
  return (
    <button
      type="button"
      onClick={openInfo}
      aria-haspopup="dialog"
      className="inline-flex items-center gap-3 rounded-[2px] bg-[#333] px-4 py-[13.3px] text-white"
    >
      <span
        aria-hidden="true"
        className="grid h-[18px] w-[18px] place-items-center rounded-full border border-white/60 text-[10px] leading-none"
      >
        i
      </span>
      <ScrambleText text="How levels work" />
    </button>
  );
}
