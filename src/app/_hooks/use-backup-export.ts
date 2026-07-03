"use client";

import { useCallback, useState } from "react";
import type { User } from "@/lib/vector-domain";

// Owns the JSON backup download. Uses raw fetch (not apiJson) because the
// response is streamed into a Blob rather than parsed as JSON.
export function useBackupExport({ currentUser }: { currentUser: User | null }) {
  const [backupExporting, setBackupExporting] = useState(false);

  const exportBackup = useCallback(async () => {
    if (!currentUser) {
      alert("Sign in before exporting a backup.");
      return;
    }

    setBackupExporting(true);
    try {
      const response = await fetch("/api/backup");
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? `Backup export failed with status ${response.status}`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `vector-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBackupExporting(false);
    }
  }, [currentUser]);

  return { backupExporting, exportBackup };
}
