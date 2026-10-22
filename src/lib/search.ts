import type { EntryMeta, Kind } from "./api-types";

export const filterEntries = (
	entries: readonly EntryMeta[],
	query: string,
	kinds: ReadonlySet<Kind>,
) => {
	const needle = query.trim().toLowerCase();
	if (needle === "" && kinds.size === 0) {
		return entries;
	}
	return entries.filter(
		(entry) =>
			(kinds.size === 0 || kinds.has(entry.kind)) &&
			(needle === "" || entry.path.toLowerCase().includes(needle)),
	);
};

export const countKinds = (entries: readonly EntryMeta[]) => {
	const counts = new Map<Kind, number>();
	for (const entry of entries) {
		counts.set(entry.kind, (counts.get(entry.kind) ?? 0) + 1);
	}
	return counts;
};
