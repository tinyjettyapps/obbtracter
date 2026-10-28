import { useMemo } from "react";
import { useElementWidth } from "../hooks/use-element-width";
import { entryUrl } from "../lib/api";
import type { EntryMeta } from "../lib/api-types";
import { imagesInFolder, useEntryIndex } from "../lib/entry-index";
import { basename, formatNumber } from "../lib/format";
import { PaneBar } from "./status-text";
import { VirtualList } from "./virtual-list";

const CELL = 112;
const GAP = 8;
const PAD = 12;

type Props = { folder: string; onSelect: (path: string) => void };

const chunk = <T,>(items: readonly T[], size: number) => {
	const rows: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		rows.push(items.slice(i, i + size));
	}
	return rows;
};

export function GalleryView({ folder, onSelect }: Props) {
	const { entries } = useEntryIndex();
	const { ref, width } = useElementWidth<HTMLDivElement>();
	const images = useMemo(
		() =>
			imagesInFolder(entries, folder).sort((a, b) =>
				a.path.localeCompare(b.path, undefined, { numeric: true }),
			),
		[entries, folder],
	);
	const columns = Math.max(
		1,
		Math.floor((width - PAD * 2 + GAP) / (CELL + GAP)),
	);
	const rows = useMemo(() => chunk(images, columns), [images, columns]);

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<PaneBar>
				<span className="font-mono text-neutral-300">{folder || "/"}</span>
				<span>{formatNumber(images.length)} images</span>
			</PaneBar>
			<div ref={ref} className="flex min-h-0 flex-1 flex-col">
				{images.length === 0 ? (
					<div className="p-3 text-xs text-neutral-500">
						No images directly in this folder.
					</div>
				) : (
					<VirtualList
						count={rows.length}
						estimateSize={CELL + 20 + GAP}
						className="min-h-0 flex-1 overflow-auto"
						renderRow={(index) => (
							<div
								className="flex pb-2"
								style={{
									gap: GAP,
									paddingInline: PAD,
									paddingTop: index === 0 ? PAD : 0,
								}}
							>
								{rows[index].map((entry) => (
									<Thumb key={entry.path} entry={entry} onSelect={onSelect} />
								))}
							</div>
						)}
					/>
				)}
			</div>
		</div>
	);
}

function Thumb({
	entry,
	onSelect,
}: {
	entry: EntryMeta;
	onSelect: (path: string) => void;
}) {
	return (
		<button
			type="button"
			onClick={() => onSelect(entry.path)}
			title={entry.path}
			className="shrink-0 text-left"
			style={{ width: CELL }}
		>
			<div
				className="checkerboard flex items-center justify-center overflow-hidden rounded border border-neutral-800 hover:border-sky-500"
				style={{ width: CELL, height: CELL }}
			>
				<img
					src={entryUrl(entry.path)}
					alt={entry.path}
					loading="lazy"
					className="max-h-full max-w-full object-contain"
				/>
			</div>
			<div className="truncate pt-0.5 text-[11px] text-neutral-400">
				{basename(entry.path)}
			</div>
		</button>
	);
}
