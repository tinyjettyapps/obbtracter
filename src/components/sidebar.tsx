import { useEffect, useMemo } from "react";
import type { EntryFilter } from "../hooks/use-entry-filter";
import type { Selection } from "../hooks/use-selection";
import { useTree } from "../hooks/use-tree";
import type { EntryMeta } from "../lib/api-types";
import { basename, dirname, formatNumber } from "../lib/format";
import type { TreeRow } from "../lib/tree";
import { FileTree } from "./file-tree";
import { KindFilter } from "./kind-filter";
import { SearchBox } from "./search-box";

type Props = {
	filter: EntryFilter;
	selected: Selection;
	checked: ReadonlySet<string>;
	anchor: string | null;
	onSelectFile: (path: string, additive: boolean) => void;
	onSelectRange: (paths: readonly string[], target: string) => void;
	onSelectFolder: (path: string) => void;
};

const toSearchRow = (entry: EntryMeta): TreeRow => ({
	type: "file",
	path: entry.path,
	name: basename(entry.path),
	dir: dirname(entry.path),
	depth: 0,
	entry,
});

export function Sidebar({
	filter,
	selected,
	checked,
	anchor,
	onSelectFile,
	onSelectRange,
	onSelectFolder,
}: Props) {
	const { filtered, searching } = filter;
	const tree = useTree(searching ? [] : filtered);
	const searchRows = useMemo(
		() => (searching ? filtered.map(toSearchRow) : []),
		[searching, filtered],
	);

	const { reveal } = tree;
	useEffect(() => {
		if (selected) {
			reveal(selected.path);
		}
	}, [selected, reveal]);

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div className="space-y-2 border-b border-neutral-800 p-2">
				<SearchBox value={filter.query} onChange={filter.setQuery} />
				<KindFilter
					counts={filter.counts}
					active={filter.kinds}
					onToggle={filter.toggleKind}
					onToggleGroup={filter.toggleGroup}
				/>
				{filter.active && (
					<div className="text-[11px] text-neutral-500">
						{formatNumber(filtered.length)} matching
					</div>
				)}
			</div>
			<FileTree
				rows={searching ? searchRows : tree.rows}
				selected={selected}
				checked={checked}
				anchor={anchor}
				onSelectFile={onSelectFile}
				onSelectRange={onSelectRange}
				onSelectFolder={onSelectFolder}
				onSetOpen={tree.setOpen}
				emptyLabel={searching ? "No matches" : "No entries"}
			/>
		</div>
	);
}
