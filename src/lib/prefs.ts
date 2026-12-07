"use client";

import { useSyncExternalStore } from "react";

/** Налаштування, що зберігаються лише в браузері (localStorage) */
const KEY = "pdr:autoNext";
const EVENT = "pdr:prefs";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Автоматичний перехід до наступного питання після правильної відповіді в тренуванні */
export function useAutoNext(): [boolean, (v: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "1",
    () => false,
  );
  const set = (v: boolean) => {
    localStorage.setItem(KEY, v ? "1" : "0");
    window.dispatchEvent(new Event(EVENT));
  };
  return [value, set];
}
