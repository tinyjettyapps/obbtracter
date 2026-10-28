import clsx from "clsx";
import { useDeferredValue, useMemo, useState } from "react";
import { formatNumber } from "../lib/format";
import type { IndexedSprite } from "./atlas-image";
import { VirtualList } from "./virtual-list";

type Props = {
	sprites: IndexedSprite[];
	active: number | null;
	highlight: number | null;
	onHover: (index: number | null) => void;
	onSelect: (index: number) => void;
};

export function AtlasSpriteList({
	sprites,
	active,
	highlight,
	onHover,
	onSelect,
}: Props) {
	const [query, setQuery] = useState("");
	const needle = useDeferredValue(query).trim().toLowerCase();
	const rows = useMemo(
		() =>
			needle === ""
				? sprites
				: sprites.filter(({ sprite }) =>
						sprite.name.toLowerCase().includes(needle),
					),
		[sprites, needle],
	);
	const activeRow = useMemo(
		() => rows.findIndex((row) => row.index === active),
		[rows, active],
	);

	return (
		<div className="flex min-h-0 w-64 shrink-0 flex-col border-l border-neutral-800">
			<div className="flex items-center gap-2 border-b border-neutral-800 p-2">
				<input
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Filter sprites"
					spellCheck={false}
					className="h-6 min-w-0 flex-1 rounded border border-neutral-800 bg-neutral-900 px-2 text-xs outline-none focus:border-neutral-600"
				/>
				<span className="text-[11px] text-neutral-500">
					{formatNumber(rows.length)}
				</span>
			</div>
			<VirtualList
				count={rows.length}
				estimateSize={30}
				getKey={(i) => rows[i].index}
				scrollToIndex={activeRow}
				className="min-h-0 flex-1 overflow-auto"
				renderRow={(i) => {
					const { sprite, index } = rows[i];
					return (
						<button
							type="button"
							onMouseEnter={() => onHover(index)}
							onMouseLeave={() => onHover(null)}
							onClick={() => onSelect(index)}
							className={clsx(
								"block w-full px-2 py-0.5 text-left text-xs",
								highlight === index
									? "bg-sky-950 text-sky-100"
									: "hover:bg-neutral-900",
							)}
						>
							<div className="truncate">{sprite.name}</div>
							<div className="text-[10px] text-neutral-500">
								{sprite.w} x {sprite.h} at {sprite.x}, {sprite.y}
							</div>
						</button>
					);
				}}
			/>
		</div>
	);
}
