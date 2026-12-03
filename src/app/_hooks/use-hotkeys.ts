"use client";

import { createContext, useContext, useEffect, useRef } from "react";

// Fired by "/" so the issue list can focus its search box.
export const FOCUS_SEARCH_EVENT = "muon:focus-search";

export const isTypingTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return Boolean(el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable));
};

// A keymap maps a key ("c", "?", "ArrowDown") or a two-key sequence
// ("g b", "s d") to a handler. The workspace shell owns the single keydown
// listener; pages add their own keys with useKeymap while they're mounted, and
// a page's keys win over the shell's.
export type Keymap = Record<string, () => void>;

export type KeymapRegistry = {
  register: (map: { current: Keymap }) => () => void;
};

export const KeymapContext = createContext<KeymapRegistry | null>(null);

export function useKeymap(map: Keymap) {
  const registry = useContext(KeymapContext);
  const ref = useRef(map);
  useEffect(() => {
    ref.current = map;
  });
  useEffect(() => registry?.register(ref), [registry]);
}

// Resolves a keydown against layered keymaps (last registered first).
// Returns the new pending prefix, or null.
export function resolveKey(
  layers: Keymap[],
  pending: string | null,
  key: string
): { handler?: () => void; pending: string | null } {
  const lookup = (combo: string) => {
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      const handler = layers[i][combo];
      if (handler) return handler;
    }
    return undefined;
  };

  if (pending) {
    return { handler: lookup(`${pending} ${key}`), pending: null };
  }
  const startsSequence = layers.some((layer) => Object.keys(layer).some((combo) => combo.startsWith(`${key} `)));
  if (startsSequence) return { pending: key };
  return { handler: lookup(key), pending: null };
}
