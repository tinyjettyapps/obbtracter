import { useCallback, useState } from "react";
import { listEntries, openSource } from "../lib/api";
import type { EntryMeta, SourceSummary } from "../lib/api-types";
import { pickArchive, pickDirectory } from "../lib/dialogs";
import { formatError } from "../lib/format";

type SourceState = {
	summary: SourceSummary | null;
	entries: EntryMeta[];
	loading: boolean;
	error: string | null;
};

const INITIAL: SourceState = {
	summary: null,
	entries: [],
	loading: false,
	error: null,
};

export const useSource = (onOpened: () => void) => {
	const [state, setState] = useState<SourceState>(INITIAL);

	const openPath = useCallback(
		async (path: string) => {
			setState((prev) => ({ ...prev, loading: true, error: null }));
			try {
				const summary = await openSource(path);
				const entries = await listEntries();
				onOpened();
				setState({ summary, entries, loading: false, error: null });
				return true;
			} catch (error) {
				setState((prev) => ({
					...prev,
					loading: false,
					error: formatError(error),
				}));
				return false;
			}
		},
		[onOpened],
	);

	const pickAndOpen = useCallback(
		async (pick: () => Promise<string | null>) => {
			try {
				const path = await pick();
				if (path) {
					await openPath(path);
				}
			} catch (error) {
				setState((prev) => ({ ...prev, error: formatError(error) }));
			}
		},
		[openPath],
	);

	const openFile = useCallback(() => pickAndOpen(pickArchive), [pickAndOpen]);
	const openFolder = useCallback(
		() => pickAndOpen(() => pickDirectory("Open folder")),
		[pickAndOpen],
	);

	return { ...state, openPath, openFile, openFolder };
};
