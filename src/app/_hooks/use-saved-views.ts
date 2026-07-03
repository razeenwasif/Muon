"use client";

import { useCallback, useState } from "react";
import {
  createSavedView,
  parseSavedViews,
  serializeSavedViews,
  type SavedView,
  type SavedViewFilters,
} from "@/lib/vector-domain";

const STORAGE_KEY = "vector.saved-views.v1";

// Saved views are a per-browser convenience, so they live in localStorage
// rather than the database — consistent with Vector being local-first.
export function useSavedViews() {
  // Lazy initializer instead of an effect: the dashboard shell is rendered
  // client-side only (the page shows a loading splash until data arrives),
  // so reading localStorage during first render cannot cause a hydration
  // mismatch. The typeof guard covers the server prerender of the splash.
  const [savedViews, setSavedViews] = useState<SavedView[]>(() =>
    typeof window === "undefined"
      ? []
      : parseSavedViews(window.localStorage.getItem(STORAGE_KEY))
  );

  const saveView = useCallback((name: string, filters: SavedViewFilters) => {
    const view = createSavedView(name, filters);
    if (!view.name) return;
    setSavedViews((prev) => {
      // Saving under an existing name replaces that view.
      const next = [...prev.filter((existing) => existing.name !== view.name), view];
      window.localStorage.setItem(STORAGE_KEY, serializeSavedViews(next));
      return next;
    });
  }, []);

  const deleteView = useCallback((id: string) => {
    setSavedViews((prev) => {
      const next = prev.filter((view) => view.id !== id);
      window.localStorage.setItem(STORAGE_KEY, serializeSavedViews(next));
      return next;
    });
  }, []);

  return { savedViews, saveView, deleteView };
}
