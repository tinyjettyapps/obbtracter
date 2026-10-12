import { createContext, useContext } from "react";
import type { EntryMeta } from "./api-types";
import { basename, dirname } from "./format";
import { isImageKind } from "./kinds";

export type EntryIndex = {
	entries: readonly EntryMeta[];
	byPath: ReadonlyMap<string, EntryMeta>;
	byBase: ReadonlyMap<string, readonly string[]>;
};

export const buildIndex = (entries: readonly EntryMeta[]): EntryIndex => {
	const byPath = new Map<string, EntryMeta>();
	const byBase = new Map<string, string[]>();
	for (const entry of entries) {
		byPath.set(entry.path, entry);
		const key = basename(entry.path).toLowerCase();
		const list = byBase.get(key);
		if (list) {
			list.push(entry.path);
		} else {
			byBase.set(key, [entry.path]);
		}
	}
	return { entries, byPath, byBase };
};

export const EntryIndexContext = createContext<EntryIndex>(buildIndex([]));

export const useEntryIndex = () => useContext(EntryIndexContext);

/** Atlas image names are relative to the .xic folder; fall back to any entry with the same basename. */
export const resolveImage = (
	index: EntryIndex,
	ownerPath: string,
	image: string,
): string | null => {
	const dir = dirname(ownerPath);
	const sibling = dir ? `${dir}/${image}` : image;
	if (index.byPath.has(sibling)) {
		return sibling;
	}
	const candidates = index.byBase.get(basename(image).toLowerCase());
	return (
		candidates?.find((path) => dirname(path) === dir) ?? candidates?.[0] ?? null
	);
};

export const imagesInFolder = (entries: readonly EntryMeta[], folder: string) =>
	entries.filter(
		(entry) => isImageKind(entry.kind) && dirname(entry.path) === folder,
	);

export const filesUnder = (entries: readonly EntryMeta[], folder: string) => {
	if (folder === "") {
		return entries.map((entry) => entry.path);
	}
	const prefix = `${folder}/`;
	return entries
		.filter((entry) => entry.path.startsWith(prefix))
		.map((entry) => entry.path);
};
