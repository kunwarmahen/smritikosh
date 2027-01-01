"use client";
import { useEffect, useState } from "react";

const KEY = "smriti-theme";

/** Light or dark: what was chosen here, or else the computer's own. */
export function useTheme() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const chosen = document.documentElement.dataset.theme;
    setDark(chosen ? chosen === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);

  const toggle = () => {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    document.documentElement.dataset.theme = next;
    localStorage.setItem(KEY, next);
  };

  return { dark, toggle };
}
