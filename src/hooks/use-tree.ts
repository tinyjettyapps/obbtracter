import { useCallback, useMemo, useState } from "react";
import type { EntryMeta } from "../lib/api-types";
import {
	ancestorsOf,
	buildTree,
	flattenTree,
	soleFolderChain,
} from "../lib/tree";

export const useTree = (entries: readonly EntryMeta[]) => {
	const root = useMemo(() => buildTree(entries), [entries]);
	const [expanded, setExpanded] = useState<ReadonlySet<string>>(
		() => new Set(soleFolderChain(root)),
	);
	const rows = useMemo(() => flattenTree(root, expanded), [root, expanded]);

	const setOpen = useCallback((path: string, open: boolean) => {
		setExpanded((prev) => {
			if (prev.has(path) === open) {
				return prev;
			}
			const next = new Set(prev);
			if (open) {
				next.add(path);
			} else {
				next.delete(path);
			}
			return next;
		});
	}, []);

	const toggle = useCallback((path: string) => {
		setExpanded((prev) => {
			const next = new Set(prev);
			if (!next.delete(path)) {
				next.add(path);
			}
			return next;
		});
	}, []);

	const reveal = useCallback((path: string) => {
		setExpanded((prev) => {
			const missing = ancestorsOf(path).filter((folder) => !prev.has(folder));
			return missing.length === 0 ? prev : new Set([...prev, ...missing]);
		});
	}, []);

	return { rows, setOpen, toggle, reveal };
};
