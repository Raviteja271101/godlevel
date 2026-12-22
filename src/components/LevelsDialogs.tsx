"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Modal from "./Modal";
import RegisterFlow from "./RegisterFlow";
import ScrambleText from "./ScrambleText";
import { howItWorks, levels } from "@/data/levels";

type Open = "none" | "info" | "register";

const Ctx = createContext<{ openRegister: () => void; openInfo: () => void } | null>(null);

export function useLevelsDialogs() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLevelsDialogs must be used inside <LevelsDialogs>");
  return ctx;
}

/**
 * Holds the two panels of the Levels page — "How levels work" and the
 * registration flow — once, so any button on the page can open either.
 */
export default function LevelsDialogs({ live, children }: { live: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState<Open>("none");
  /* Bumping the key throws the flow away, so a finished registration does not
     greet the next person who opens the panel on the same screen. */
  const [flowKey, setFlowKey] = useState(0);
  const [finished, setFinished] = useState(false);

  const closeRegister = useCallback(() => {
    setOpen((cur) => (cur === "register" ? "none" : cur));
    if (finished) {
      setFinished(false);
      setFlowKey((k) => k + 1);
    }
  }, [finished]);

  const ctx = useMemo(
    () => ({ openRegister: () => setOpen("register"), openInfo: () => setOpen("info") }),
    [],
  );

  return (
    <Ctx.Provider value={ctx}>
      {children}

      <Modal open={open === "info"} onClose={() => setOpen((cur) => (cur === "info" ? "none" : cur))} label="How levels work">
        <ol className="space-y-8">
          {howItWorks.steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[3ch_1fr] gap-x-4">
              <span className="opacity-50">0{i + 1}</span>
              <div>
                <p className="font-medium">{s.title}</p>
                <p className="mt-2 opacity-60">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="hairline mt-8 pt-5">
          <p className="eyebrow opacity-50">The levels</p>
          <ul className="mt-4 space-y-3">
            {levels.map((l) => (
              <li key={l.id} className="flex justify-between">
                <span>{l.label}</span>
                <span className="tabular-nums opacity-60">from {l.minPoints.toLocaleString("en-IN")} pts</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={ctx.openRegister}
            className="arrow-link rounded-[2px] bg-bubble px-5 py-[13.3px] text-white"
          >
            <ScrambleText text="Register now" />
          </button>
        </div>
      </Modal>

      <Modal open={open === "register"} onClose={closeRegister} label="Register">
        <RegisterFlow key={flowKey} live={live} onComplete={() => setFinished(true)} onClose={closeRegister} />
      </Modal>
    </Ctx.Provider>
  );
}
