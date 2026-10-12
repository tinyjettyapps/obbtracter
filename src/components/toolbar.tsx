import { FileArchive, FolderOpen, Settings } from "lucide-react";
import type { Selection } from "../hooks/use-selection";
import type {
	EntryMeta,
	ExtractOptions,
	SourceSummary,
} from "../lib/api-types";
import { formatNumber, formatSize } from "../lib/format";
import { ExtractControls } from "./extract-controls";
import { barButton } from "./status-text";

type Props = {
	summary: SourceSummary | null;
	entries: readonly EntryMeta[];
	filterActive: boolean;
	selected: Selection;
	checked: ReadonlySet<string>;
	options: ExtractOptions;
	loading: boolean;
	error: string | null;
	onOpenFile: () => void;
	onOpenFolder: () => void;
	onOpenSettings: () => void;
};

export function Toolbar({
	summary,
	entries,
	filterActive,
	selected,
	checked,
	options,
	loading,
	error,
	onOpenFile,
	onOpenFolder,
	onOpenSettings,
}: Props) {
	return (
		<header className="flex h-10 shrink-0 items-center gap-3 border-b border-neutral-800 bg-neutral-900 px-3">
			<button
				type="button"
				className={barButton}
				disabled={loading}
				onClick={onOpenFile}
				title="Open file"
			>
				<FileArchive className="size-3.5" />
				<span className="hidden lg:inline">Open file</span>
			</button>
			<button
				type="button"
				className={barButton}
				disabled={loading}
				onClick={onOpenFolder}
				title="Open folder"
			>
				<FolderOpen className="size-3.5" />
				<span className="hidden lg:inline">Open folder</span>
			</button>
			{loading && <span className="text-xs text-neutral-500">Opening...</span>}
			{summary && (
				<div className="flex min-w-0 items-center gap-2 overflow-hidden text-xs text-neutral-400">
					<span
						className="truncate font-medium text-neutral-200"
						title={summary.path}
					>
						{summary.name}
					</span>
					<span className="rounded bg-neutral-800 px-1.5 py-px text-[11px]">
						{summary.format}
					</span>
					<span className="truncate whitespace-nowrap">
						{formatNumber(summary.entries)} files,{" "}
						{formatSize(summary.totalSize)}
					</span>
				</div>
			)}
			{error && (
				<span className="max-w-96 truncate text-xs text-red-400" title={error}>
					{error}
				</span>
			)}
			<div className="ml-auto flex min-w-0 justify-end">
				{summary && (
					<ExtractControls
						entries={entries}
						filterActive={filterActive}
						selected={selected}
						checked={checked}
						options={options}
					/>
				)}
			</div>
			<button
				type="button"
				className={barButton}
				onClick={onOpenSettings}
				title="Settings (Cmd+,)"
				aria-label="Settings"
			>
				<Settings className="size-3.5" />
			</button>
		</header>
	);
}
