import { useCallback, useEffect, useState } from "react";
import { ArchiveError } from "../domain/ArchiveError";
import { loadArchive } from "../domain/loadArchive";
import type { CovidDataset } from "../domain/types";

interface ArchiveState {
  readonly dataset: CovidDataset | null;
  readonly error: string | null;
  readonly isLoading: boolean;
}

/** Loads the archive once. A failed reload keeps the data that is already on screen. */
export function useArchive(): ArchiveState & { readonly reload: () => void } {
  const [state, setState] = useState<ArchiveState>({ dataset: null, error: null, isLoading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadArchive(controller.signal).then(
      (dataset) => {
        if (!controller.signal.aborted) setState({ dataset, error: null, isLoading: false });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Loading the archive failed", error);
        const message =
          error instanceof ArchiveError
            ? error.message
            : "Beim Verarbeiten der Daten ist ein unerwarteter Fehler aufgetreten.";
        setState(({ dataset }) => ({ dataset, error: message, isLoading: false }));
      },
    );
    return () => {
      controller.abort();
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setState(({ dataset }) => ({ dataset, error: null, isLoading: true }));
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, reload };
}
