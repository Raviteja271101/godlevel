"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/** Inertial scrolling for the whole document. Disabled for reduced-motion users. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    /* The reference's settings: Lenis defaults (lerp 0.1, touch multiplier 1)
       rather than a fixed-duration tween, which is what gives its scroll the
       lighter, more responsive feel. */
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      anchors: { offset: -100 },
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    /* The mobile menu sets data-menu-open on <html>; the cart drawer sets
       data-cart-open; the Levels panels set data-modal-open. Pause here while
       any is up: body overflow stops the user scrolling, but not Lenis, which
       drives the page with scripted scrolls of its own. */
    const PANEL_FLAGS = ["data-menu-open", "data-cart-open", "data-modal-open"];
    const syncPanels = () => {
      const root = document.documentElement;
      if (PANEL_FLAGS.some((flag) => root.hasAttribute(flag))) lenis.stop();
      else lenis.start();
    };
    syncPanels();
    const menuWatch = new MutationObserver(syncPanels);
    menuWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: PANEL_FLAGS,
    });

    return () => {
      menuWatch.disconnect();
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return null;
}
