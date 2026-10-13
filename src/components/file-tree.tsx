import clsx from "clsx";
import { ChevronDown, ChevronRight, Folder, FolderOpen } from "lucide-react";
import {
	type KeyboardEvent,
	type MouseEvent,
	useCallback,
	useMemo,
} from "react";
import type { Selection } from "../hooks/use-selection";
import { formatNumber, formatSize } from "../lib/format";
import { kindMeta } from "../lib/kinds";
import { fileRange } from "../lib/row-range";
import type { TreeRow } from "../lib/tree";
import { VirtualList } from "./virtual-list";

type Props = {
	rows: TreeRow[];
	selected: Selection;
	checked: ReadonlySet<string>;
	anchor: string | null;
	onSelectFile: (path: string, additive: boolean) => void;
	onSelectRange: (paths: readonly string[], target: string) => void;
	onSelectFolder: (path: string) => void;
	onSetOpen: (path: string, open: boolean) => void;
	emptyLabel: string;
};

const ROW_HEIGHT = 22;

export function FileTree({
	rows,
	selected,
	checked,
	anchor,
	onSelectFile,
	onSelectRange,
	onSelectFolder,
	onSetOpen,
	emptyLabel,
}: Props) {
	const selectedIndex = useMemo(
		() => rows.findIndex((row) => row.path === selected?.path),
		[rows, selected],
	);

	/** Click: select; Cmd/Ctrl toggles a file; Shift checks the files from the anchor. */
	const activate = useCallback(
		(row: TreeRow, event: MouseEvent<HTMLButtonElement>) => {
			const range = event.shiftKey ? fileRange(rows, anchor, row.path) : null;
			if (range) {
				onSelectRange(range, row.path);
				return;
			}
			switch (row.type) {
				case "folder":
					onSelectFolder(row.path);
					onSetOpen(row.path, !row.open);
					break;
				case "file":
					onSelectFile(row.path, event.metaKey || event.ctrlKey);
					break;
			}
		},
		[rows, anchor, onSelectFile, onSelectRange, onSelectFolder, onSetOpen],
	);

	const select = useCallback(
		(row: TreeRow) => {
			switch (row.type) {
				case "folder":
					onSelectFolder(row.path);
					break;
				case "file":
					onSelectFile(row.path, false);
					break;
			}
		},
		[onSelectFile, onSelectFolder],
	);

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const current = rows[selectedIndex];
		switch (event.key) {
			case "ArrowDown":
			case "ArrowUp": {
				event.preventDefault();
				const step = event.key === "ArrowDown" ? 1 : -1;
				const next = rows[selectedIndex < 0 ? 0 : selectedIndex + step];
				if (next) {
					select(next);
				}
				break;
			}
			case "ArrowRight":
				if (current?.type === "folder") {
					event.preventDefault();
					onSetOpen(current.path, true);
				}
				break;
			case "ArrowLeft":
				if (current?.type === "folder") {
					event.preventDefault();
					onSetOpen(current.path, false);
				}
				break;
		}
	};

	if (rows.length === 0) {
		return <div className="p-3 text-xs text-neutral-500">{emptyLabel}</div>;
	}

	return (
		<VirtualList
			count={rows.length}
			estimateSize={ROW_HEIGHT}
			getKey={(index) => rows[index].path}
			scrollToIndex={selectedIndex}
			onKeyDown={onKeyDown}
			className="min-h-0 flex-1 overflow-auto outline-none"
			renderRow={(index) => {
				const row = rows[index];
				return (
					<TreeRowView
						row={row}
						active={row.path === selected?.path}
						checked={checked.has(row.path)}
						onActivate={(event) => activate(row, event)}
					/>
				);
			}}
		/>
	);
}

type RowProps = {
	row: TreeRow;
	active: boolean;
	checked: boolean;
	onActivate: (event: MouseEvent<HTMLButtonElement>) => void;
};

function TreeRowView({ row, active, checked, onActivate }: RowProps) {
	const className = clsx(
		"flex h-[22px] w-full items-center gap-1 pr-2 text-left text-xs whitespace-nowrap select-none",
		active && "bg-neutral-800 text-white",
		!active && checked && "bg-sky-950/60 text-sky-100",
		!active && !checked && "text-neutral-300 hover:bg-neutral-900",
	);
	const style = { paddingLeft: row.depth * 12 + 6 };

	switch (row.type) {
		case "folder": {
			const Chevron = row.open ? ChevronDown : ChevronRight;
			const FolderIcon = row.open ? FolderOpen : Folder;
			return (
				<button
					type="button"
					tabIndex={-1}
					className={className}
					style={style}
					onClick={onActivate}
				>
					<Chevron className="size-3 shrink-0 text-neutral-500" />
					<FolderIcon className="size-3.5 shrink-0 text-yellow-600" />
					<span className="truncate">{row.name}</span>
					<span className="ml-auto pl-2 text-[11px] text-neutral-500">
						{formatNumber(row.count)}
					</span>
				</button>
			);
		}
		case "file": {
			const { icon: Icon, tone } = kindMeta[row.entry.kind];
			return (
				<button
					type="button"
					tabIndex={-1}
					className={className}
					style={style}
					onClick={onActivate}
				>
					<span className="size-3 shrink-0" />
					<Icon className={clsx("size-3.5 shrink-0", tone)} />
					<span className="truncate">{row.name}</span>
					{row.dir && (
						<span className="truncate text-[11px] text-neutral-600">
							{row.dir}
						</span>
					)}
					<span className="ml-auto pl-2 text-[11px] text-neutral-500">
						{formatSize(row.entry.size)}
					</span>
				</button>
			);
		}
	}
}
