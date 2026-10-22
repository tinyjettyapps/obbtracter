import { useCallback, useMemo, useState } from "react";
import type { EntryMeta, Kind } from "../lib/api-types";
import { countKinds, filterEntries } from "../lib/search";
import { useDebouncedValue } from "./use-debounced-value";

const NO_KINDS: ReadonlySet<Kind> = new Set();

/** Search text and kind chips, independent of the entries so it can be reset on open. */
export const useFilterState = () => {
	const [query, setQuery] = useState("");
	const [kinds, setKinds] = useState<ReadonlySet<Kind>>(NO_KINDS);

	const toggleKind = useCallback(
		(kind: Kind) =>
			setKinds((prev) => {
				const next = new Set(prev);
				if (!next.delete(kind)) {
					next.add(kind);
				}
				return next;
			}),
		[],
	);

	/** Turns every kind in the group on, or off when all of them are already on. */
	const toggleGroup = useCallback(
		(group: readonly Kind[]) =>
			setKinds((prev) => {
				const allOn = group.every((kind) => prev.has(kind));
				const next = new Set(prev);
				for (const kind of group) {
					if (allOn) {
						next.delete(kind);
					} else {
						next.add(kind);
					}
				}
				return next;
			}),
		[],
	);

	const reset = useCallback(() => {
		setQuery("");
		setKinds(NO_KINDS);
	}, []);

	return { query, setQuery, kinds, toggleKind, toggleGroup, reset };
};

type FilterState = ReturnType<typeof useFilterState>;

/** Applies the filter; `filtered` drives both the tree and extraction. */
export const useEntryFilter = (
	entries: readonly EntryMeta[],
	state: FilterState,
) => {
	const debounced = useDebouncedValue(state.query, 150);
	const searching = debounced.trim() !== "";
	const counts = useMemo(() => countKinds(entries), [entries]);
	const filtered = useMemo(
		() => filterEntries(entries, debounced, state.kinds),
		[entries, debounced, state.kinds],
	);
	return {
		...state,
		counts,
		filtered,
		searching,
		active: searching || state.kinds.size > 0,
	};
};

export type EntryFilter = ReturnType<typeof useEntryFilter>;
