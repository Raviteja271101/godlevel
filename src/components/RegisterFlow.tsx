"use client";

import { useEffect, useRef, useState } from "react";
import CropMarks from "./CropMarks";
import ScrambleText from "./ScrambleText";
import { registration } from "@/data/levels";
import { formatPrice } from "@/lib/price";
import {
  DISCIPLINES,
  STATES,
  STEP_FIELDS,
  clean,
  emptyRegistration,
  hasErrors,
  validateAddress,
  validateYou,
  type FieldErrors,
  type Registration,
} from "@/lib/registration";

type Step = 1 | 2 | 3 | "done";

const STEP_NAMES = ["You", "Address", "Payment"] as const;

const FIELD =
  "mt-[10px] w-full border-b bg-transparent py-3 outline-none transition-colors duration-300 placeholder:text-ink-30 focus:border-ink";
const BUTTON = "arrow-link rounded-[2px] bg-bubble px-5 py-[13.3px] text-white disabled:opacity-40";
const ERROR_INK = "text-[#c4120f]";
/* The button row stays pinned to the bottom of the panel while the form above
   it scrolls, so Continue is never below the fold on a short screen. */
const ACTIONS = "hairline sticky bottom-0 z-10 flex items-center bg-paper pb-1 pt-5";

const idFor = (key: keyof Registration) => `reg-${key}`;

/** The step a field belongs to, for sending a server-side error back to it. */
const stepOf = (key: keyof Registration): 1 | 2 =>
  (STEP_FIELDS[1] as readonly string[]).includes(key) ? 1 : 2;

/**
 * The registration flow: 1 You (name, email, mobile) → 2 Address (and
 * discipline, and whether to appear on the board) → 3 Payment → done.
 *
 * Each step is checked before moving on, and the server checks everything
 * again. Entries are kept if the panel is closed part-way (the component
 * stays mounted) but are held in memory only — nothing is written to storage.
 */
export default function RegisterFlow({
  live,
  onComplete,
  onClose,
}: {
  /** True when the database and Cashfree have keys, so payment is real. */
  live: boolean;
  onComplete: () => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>(1);
  const [data, setData] = useState<Registration>(emptyRegistration);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  /* After a step change, put focus on the new step's heading so a screen
     reader announces it and the keyboard continues from there. Skipped on
     first render, when the panel is still closed. */
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const go = (next: Step) => {
    moved.current = true;
    setStep(next);
  };

  const focusFirst = (found: FieldErrors, order: readonly (keyof Registration)[]) => {
    const first = order.find((k) => found[k]);
    if (first) document.getElementById(idFor(first))?.focus();
  };

  const set =
    <K extends keyof Registration>(key: K) =>
    (value: Registration[K]) => {
      setData((d) => ({ ...d, [key]: value }));
      setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
    };

  const text = (key: Exclude<keyof Registration, "showOnBoard">) => ({
    id: idFor(key),
    name: key,
    value: data[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(key)(e.target.value),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${idFor(key)}-error` : undefined,
    className: `${FIELD} ${errors[key] ? "border-[#c4120f]" : "border-hair"}`,
  });

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1 || step === 2) {
      const found = step === 1 ? validateYou(data) : validateAddress(data);
      setErrors(found);
      if (hasErrors(found)) {
        focusFirst(found, STEP_FIELDS[step]);
        return;
      }
      go(step === 1 ? 2 : 3);
    }
  };

  const pay = async () => {
    setPaying(true);
    setPayError(null);
    /* Once Cashfree's checkout takes over, the page navigates away; keep the
       button busy until then instead of flashing it back to ready. */
    let leaving = false;
    try {
      const res = await fetch("/api/levels/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clean(data)),
      });
      const body: {
        error?: string;
        errors?: FieldErrors;
        paymentSessionId?: string;
        mode?: "sandbox" | "production";
      } = await res.json().catch(() => ({}));

      /* 422: the server disagreed with a field. 409: this email already paid. */
      if (res.status === 422 || res.status === 409) {
        const found = body.errors ?? {};
        setErrors(found);
        const first = (Object.keys(found) as (keyof Registration)[])[0];
        go(first ? stepOf(first) : 1);
        return;
      }
      if (!res.ok) {
        setPayError(body.error ?? "We could not complete that. Please try again.");
        return;
      }

      if (body.paymentSessionId && body.mode) {
        /* Real payment: hand over to Cashfree's own checkout (UPI, cards,
           netbanking). It returns the person to /levels/payment afterwards.
           Loaded on demand so it is not part of the page's first load. */
        const { load } = await import("@cashfreepayments/cashfree-js");
        const cashfree = await load({ mode: body.mode });
        if (!cashfree) {
          setPayError("The payment window could not load. Please try again.");
          return;
        }
        leaving = true;
        const result = await cashfree.checkout({ paymentSessionId: body.paymentSessionId, redirectTarget: "_self" });
        if (result?.error) {
          leaving = false;
          setPayError(result.error.message ?? "The payment window could not open. Please try again.");
        }
        return;
      }

      /* No keys on the server: the preview ends here. */
      go("done");
      onComplete();
    } catch {
      setPayError("We could not complete that. Please check your connection and try again.");
    } finally {
      if (!leaving) setPaying(false);
    }
  };

  const c = clean(data);

  return (
    <div>
      {/* Progress. The current step is framed in crop marks, as the contact
          form's chosen topic is. */}
      {step !== "done" && (
        <ol aria-label="Registration steps" className="mb-8 flex flex-wrap gap-x-2 gap-y-3">
          {STEP_NAMES.map((name, i) => {
            const current = step === i + 1;
            return (
              <li
                key={name}
                aria-current={current ? "step" : undefined}
                className={`relative px-2 py-2 ${current ? "opacity-100" : "opacity-50"}`}
              >
                {current && <CropMarks className="m-px" />}[ 0{i + 1} {name} ]
              </li>
            );
          })}
        </ol>
      )}

      {/* ---------------- 1 · You ---------------- */}
      {step === 1 && (
        <form onSubmit={next} noValidate className="space-y-[34px]">
          <h2 ref={heading} tabIndex={-1} className="display text-[28px] outline-none">
            Tell us who you are.
          </h2>

          <Field id={idFor("name")} label="Full name" error={errors.name}>
            <input {...text("name")} type="text" autoComplete="name" placeholder="Your name" />
          </Field>
          <Field id={idFor("email")} label="Email" error={errors.email}>
            <input
              {...text("email")}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className={`${text("email").className} normal-case`}
            />
          </Field>
          <Field id={idFor("phone")} label="Mobile number" error={errors.phone}>
            <input
              {...text("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="10-digit mobile number"
            />
          </Field>

          <div className={`${ACTIONS} justify-end`}>
            <button type="submit" className={BUTTON}>
              <ScrambleText text="Continue" />
            </button>
          </div>
        </form>
      )}

      {/* ---------------- 2 · Address ---------------- */}
      {step === 2 && (
        <form onSubmit={next} noValidate className="space-y-[34px]">
          <h2 ref={heading} tabIndex={-1} className="display text-[28px] outline-none">
            Where do we find you?
          </h2>

          <Field id={idFor("line1")} label="Address" error={errors.line1}>
            <input {...text("line1")} type="text" autoComplete="address-line1" placeholder="Flat, building, street" />
          </Field>
          <Field id={idFor("line2")} label="Area, landmark" optional error={errors.line2}>
            <input {...text("line2")} type="text" autoComplete="address-line2" placeholder="Area, landmark" />
          </Field>
          <div className="grid gap-[34px] sm:grid-cols-2 sm:gap-x-6">
            <Field id={idFor("city")} label="City" error={errors.city}>
              <input {...text("city")} type="text" autoComplete="address-level2" placeholder="City" />
            </Field>
            <Field id={idFor("pin")} label="PIN code" error={errors.pin}>
              <input
                {...text("pin")}
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                placeholder="6-digit PIN"
              />
            </Field>
          </div>
          <Field id={idFor("state")} label="State" error={errors.state}>
            <select {...text("state")} autoComplete="address-level1">
              <option value="">Choose your state</option>
              {STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>

          <fieldset>
            <legend className="eyebrow opacity-50">What do you do? (optional)</legend>
            <div role="radiogroup" className="mt-4 flex flex-wrap gap-x-2 gap-y-3">
              {DISCIPLINES.map((d) => {
                const on = data.discipline === d;
                return (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("discipline")(on ? "" : d)}
                    className={`relative px-2 py-2 transition-opacity duration-300 ${
                      on ? "opacity-100" : "opacity-50 hover:opacity-100"
                    }`}
                  >
                    {on && <CropMarks className="m-px" />}[ {d} ]
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={data.showOnBoard}
              onChange={(e) => set("showOnBoard")(e.target.checked)}
              className="mt-[1px] h-4 w-4 shrink-0 accent-black"
            />
            <span>
              Show my name and city on the Levels board.
              <span className="block opacity-50">Optional. Your email, number and address are never shown.</span>
            </span>
          </label>

          <div className={`${ACTIONS} justify-between`}>
            <button type="button" onClick={() => go(1)} className="opacity-60 transition-opacity hover:opacity-100">
              [ Back ]
            </button>
            <button type="submit" className={BUTTON}>
              <ScrambleText text="Continue" />
            </button>
          </div>
        </form>
      )}

      {/* ---------------- 3 · Payment ---------------- */}
      {step === 3 && (
        <div className="space-y-[34px]">
          <h2 ref={heading} tabIndex={-1} className="display text-[28px] outline-none">
            Review and pay.
          </h2>

          <dl className="space-y-5">
            <Summary title="You" onEdit={() => go(1)}>
              <p>{c.name}</p>
              <p className="normal-case">{c.email}</p>
              <p>+91 {c.phone.slice(0, 5)} {c.phone.slice(5)}</p>
            </Summary>
            <Summary title="Address" onEdit={() => go(2)}>
              <p>{c.line1}</p>
              {c.line2 && <p>{c.line2}</p>}
              <p>
                {c.city}, {c.state} {c.pin}
              </p>
            </Summary>
          </dl>

          <div className="hairline pt-5">
            <div className="flex justify-between font-medium">
              <span>Registration</span>
              <span>{formatPrice(registration.fee)}</span>
            </div>
            <p className="mt-3 opacity-50">Inclusive of GST</p>
          </div>

          {/* Without keys on the server, say so plainly. With them, Pay opens
              Cashfree's own checkout (UPI, cards, netbanking) — card details
              are never typed into this page. */}
          {live ? (
            <p className="opacity-50">You will pay securely on Cashfree, by UPI, card or netbanking.</p>
          ) : (
            <p className="border border-hair p-4" role="note">
              <span className="eyebrow">Preview</span>
              <span className="mt-2 block opacity-60">
                The payment gateway is not connected yet. Nothing will be charged and nothing is saved.
              </span>
            </p>
          )}

          {payError && (
            <p role="alert" className={ERROR_INK}>
              {payError}
            </p>
          )}

          <div className={`${ACTIONS} justify-between`}>
            <button
              type="button"
              onClick={() => go(2)}
              disabled={paying}
              className="opacity-60 transition-opacity hover:opacity-100 disabled:opacity-30"
            >
              [ Back ]
            </button>
            <button type="button" onClick={pay} disabled={paying} aria-busy={paying} className={BUTTON}>
              <ScrambleText
                text={paying ? "Processing" : live ? `Pay ${formatPrice(registration.fee)}` : "Complete (preview)"}
              />
            </button>
          </div>
        </div>
      )}

      {/* ---------------- Done ---------------- */}
      {step === "done" && (
        <div className="space-y-[34px]" role="status">
          {/* Only the preview ends here; a real payment ends on /levels/payment. */}
          <h2 ref={heading} tabIndex={-1} className="display text-[28px] outline-none">
            That is the whole flow.
          </h2>
          <p className="measure max-w-none">
            This was a preview: no payment was taken and your details were not saved.
          </p>
          <div className={`${ACTIONS} justify-end`}>
            <button type="button" onClick={onClose} className={BUTTON}>
              <ScrambleText text="Close" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({
  id,
  label,
  optional,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="eyebrow opacity-50">
        {label}
        {optional ? " (optional)" : ""}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className={`mt-2 ${ERROR_INK}`}>
          {error}
        </p>
      )}
    </div>
  );
}

function Summary({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <dt className="eyebrow opacity-50">{title}</dt>
        <dd className="mt-2 space-y-1">{children}</dd>
      </div>
      <button type="button" onClick={onEdit} className="opacity-60 transition-opacity hover:opacity-100">
        [ Edit ]
      </button>
    </div>
  );
}
