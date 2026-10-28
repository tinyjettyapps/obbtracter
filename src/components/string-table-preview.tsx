import { useDeferredValue, useMemo, useState } from "react";
import { useDecoded } from "../hooks/use-entry-data";
import type { StringTable } from "../lib/api-types";
import { formatNumber } from "../lib/format";
import { HexPreview } from "./hex-preview";
import { Loading, PaneBar } from "./status-text";
import { VirtualList } from "./virtual-list";

const isTable = (data: unknown): data is StringTable =>
	typeof data === "object" &&
	data !== null &&
	Array.isArray((data as StringTable).entries);

export function StringTablePreview({ path }: { path: string }) {
	const { data, error, loading } = useDecoded<StringTable>(path);
	if (loading) {
		return <Loading />;
	}
	if (error || !isTable(data)) {
		return (
			<HexPreview
				path={path}
				notice={
					error
						? `String table decode failed: ${error}`
						: "No decoded string table available."
				}
			/>
		);
	}
	return <TableView entries={data.entries} />;
}

function TableView({ entries }: { entries: StringTable["entries"] }) {
	const [query, setQuery] = useState("");
	const deferred = useDeferredValue(query).trim().toLowerCase();
	const rows = useMemo(
		() =>
			deferred === ""
				? entries
				: entries.filter(
						(row) =>
							row.key.toLowerCase().includes(deferred) ||
							row.value.toLowerCase().includes(deferred),
					),
		[entries, deferred],
	);

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<PaneBar>
				<input
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Filter keys and values"
					spellCheck={false}
					className="h-6 w-64 rounded border border-neutral-800 bg-neutral-900 px-2 text-xs text-neutral-200 outline-none focus:border-neutral-600"
				/>
				<span>
					{formatNumber(rows.length)} / {formatNumber(entries.length)}
				</span>
			</PaneBar>
			<div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2 border-b border-neutral-800 px-3 py-1 text-[11px] text-neutral-500">
				<span>Key</span>
				<span>Value</span>
			</div>
			<VirtualList
				count={rows.length}
				estimateSize={24}
				className="min-h-0 flex-1 overflow-auto"
				renderRow={(index) => (
					<div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2 border-b border-neutral-900 px-3 py-1 text-xs select-text">
						<span className="font-mono break-all text-violet-300">
							{rows[index].key}
						</span>
						<span className="break-words whitespace-pre-wrap text-neutral-300">
							{rows[index].value}
						</span>
					</div>
				)}
			/>
		</div>
	);
}
