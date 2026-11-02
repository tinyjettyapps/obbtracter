import type { TreeRow } from "./tree";

/**
 * File paths between the anchor row and the target row, inclusive, in display
 * order. Folder rows are skipped: a range checks only the files it shows.
 * Null when the anchor is not among the visible rows.
 */
export const fileRange = (
	rows: readonly TreeRow[],
	anchor: string | null,
	target: string,
): string[] | null => {
	const from = rows.findIndex((row) => row.path === anchor);
	const to = rows.findIndex((row) => row.path === target);
	if (from < 0 || to < 0) {
		return null;
	}
	const [start, end] = from <= to ? [from, to] : [to, from];
	return rows
		.slice(start, end + 1)
		.filter((row) => row.type === "file")
		.map((row) => row.path);
};
