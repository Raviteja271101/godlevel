import type { Metadata } from "next";
import { connection } from "next/server";
import LevelsBoard, { type BoardMember } from "@/components/LevelsBoard";
import LevelsDialogs from "@/components/LevelsDialogs";
import { InfoButton, RegisterButton } from "@/components/LevelsButtons";
import ScrambleText from "@/components/ScrambleText";
import SpreadWords from "@/components/SpreadWords";
import { levelFor, levels, members } from "@/data/levels";
import { site } from "@/data/site";
import { paymentsLive } from "@/lib/levels-payments";

export const metadata: Metadata = {
  title: "Levels",
  description: `Register with ${site.name}, earn points and move up the levels.`,
};

const intro = [
  "Every member has a level.",
  "Your points decide it.",
  "Register to join the board, and watch yourself move up.",
];

/* Ranked by points, then each member's level worked out from them. */
const board: BoardMember[] = [...members]
  .sort((a, b) => b.points - a.points)
  .map((m, i) => ({ ...m, levelId: levelFor(m.points).id, rank: i + 1 }));

/**
 * Levels, laid out on the same 12-column grid as the contact page: a ▪ tag in
 * column 2 and the content from column 7. Registering and "How levels work"
 * open as panels (see LevelsDialogs) rather than leaving the page.
 */
export default async function LevelsPage() {
  /* Whether payments are live depends on keys in the server's environment, so
     this page is built per request rather than once at build time. */
  await connection();
  return (
    <LevelsDialogs live={paymentsLive()}>
      {/* ---- Statement ---- */}
      <section className="gutter pt-[120px] md:pt-[164px]">
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-x-[1.39vw]">
          <p className="eyebrow self-start lg:col-span-4 lg:col-start-2">
            <ScrambleText text="Levels" trigger="view" />
          </p>
          <div className="lg:col-span-5 lg:col-start-7">
            <h1 className="display t-statement mt-4 lg:mt-0">Find your level.</h1>
            <div className="mt-8">
              {intro.map((line) => (
                <p key={line} className="measure max-w-none">
                  {line}
                </p>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <RegisterButton />
              <InfoButton />
            </div>
          </div>
        </div>
      </section>

      {/* ---- The board ---- */}
      <section className="gutter pt-24 md:pt-[140px]">
        <p className="eyebrow">
          <ScrambleText text="The board" trigger="view" />
        </p>
        <div className="mt-8">
          <LevelsBoard levels={levels} members={board} />
        </div>
      </section>

      {/* ---- Close ---- */}
      <section className="gutter py-24 md:py-[160px]">
        <div className="lg:px-[7.8vw]">
          <SpreadWords
            text="Come find your level. Take part. Move up."
            className="display text-[2rem] leading-none tracking-[-0.03em] sm:text-[2.5rem] lg:text-[3.3vw]"
          />
          <div className="mt-10">
            <RegisterButton />
          </div>
        </div>
      </section>
    </LevelsDialogs>
  );
}
