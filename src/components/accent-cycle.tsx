"use client";

import { useEffect } from "react";

export function AccentCycle() {
  useEffect(() => {
    const root = document.documentElement;
    root.style.removeProperty("--accent");
    root.dataset.accent = "spectrum";

    return () => {
      delete root.dataset.accent;
    };
  }, []);

  return null;
}
