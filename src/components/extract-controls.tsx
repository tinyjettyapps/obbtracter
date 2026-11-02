import { Download, Filter, FolderDown } from "lucide-react";
import { useMemo } from "react";
import { useExtract } from "../hooks/use-extract";
import type { Selection } from "../hooks/use-selection";
import type { EntryMeta, ExtractOptions } from "../lib/api-types";
import { filesUnder } from "../lib/entry-index";
import { dirname, formatNumber } from "../lib/format";
import { barButton } from "./status-text";

type Props = {
	/** The filtered entries: folder and matching extraction follow the search and kind chips. */
	entries: readonly EntryMeta[];
	filterActive: boolean;
	selected: Selection;
	checked: ReadonlySet<string>;
	options: ExtractOptions;
};

export function ExtractControls({
	entries,
	filterActive,
	selected,
	checked,
	options,
}: Props) {
	const { busy, result, run } = useExtract();

	const selectedPaths = useMemo(() => {
		if (checked.size > 0) {
			return [...checked];
		}
		return selected?.type === "file" ? [selected.path] : [];
	}, [checked, selected]);

	const folder = useMemo(() => {
		switch (selected?.type) {
			case "folder":
				return selected.path;
			case "file":
				return dirname(selected.path);
			default:
				return null;
		}
	}, [selected]);

	const folderPaths = useMemo(
		() => (folder === null ? [] : filesUnder(entries, folder)),
		[entries, folder],
	);

	const matchingPaths = useMemo(
		() => (filterActive ? entries.map((entry) => entry.path) : []),
		[entries, filterActive],
	);

	return (
		<div className="flex min-w-0 items-center gap-2">
			<button
				type="button"
				className={barButton}
				disabled={busy || selectedPaths.length === 0}
				onClick={() => run(selectedPaths, options)}
			>
				<Download className="size-3.5" />
				Extract selected ({formatNumber(selectedPaths.length)})
			</button>
			<button
				type="button"
				className={barButton}
				disabled={busy || folderPaths.length === 0}
				onClick={() => run(folderPaths, options)}
			>
				<FolderDown className="size-3.5" />
				Extract folder ({formatNumber(folderPaths.length)})
			</button>
			{filterActive && (
				<button
					type="button"
					className={barButton}
					disabled={busy || matchingPaths.length === 0}
					onClick={() => run(matchingPaths, options)}
				>
					<Filter className="size-3.5" />
					Extract matching ({formatNumber(matchingPaths.length)})
				</button>
			)}
			{busy && (
				<span className="truncate text-xs text-neutral-500">Extracting...</span>
			)}
			{result?.type === "ok" && (
				<span className="truncate text-xs text-emerald-400">
					Extracted {formatNumber(result.count)} files
				</span>
			)}
			{result?.type === "error" && (
				<span
					className="min-w-0 max-w-80 truncate text-xs text-red-400"
					title={result.message}
				>
					{result.message}
				</span>
			)}
		</div>
	);
}
