import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useHead } from "../hooks/use-entry-data";
import type { Selection } from "../hooks/use-selection";
import { filesUnder, useEntryIndex } from "../lib/entry-index";
import { formatNumber, formatSize, toHex } from "../lib/format";
import { kindMeta } from "../lib/kinds";

type Props = { selected: Selection; checkedCount: number };

function CopyPath({ path }: { path: string }) {
	const [copied, setCopied] = useState(false);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(path);
			setCopied(true);
			setTimeout(() => setCopied(false), 1200);
		} catch {
			setCopied(false);
		}
	};
	const Icon = copied ? Check : Copy;
	return (
		<button
			type="button"
			onClick={copy}
			title="Copy path"
			className="flex min-w-0 items-center gap-1 text-neutral-200 hover:text-white"
		>
			<span className="truncate font-mono">{path || "/"}</span>
			<Icon className="size-3 shrink-0 text-neutral-500" />
		</button>
	);
}

function Head({ path }: { path: string }) {
	const { data, error } = useHead(path, 16);
	return (
		<span
			className="truncate font-mono text-neutral-400"
			title={error ?? undefined}
		>
			{error ? "unreadable" : data ? toHex(data) : "..."}
		</span>
	);
}

export function DetailPanel({ selected, checkedCount }: Props) {
	const index = useEntryIndex();
	if (!selected) {
		return <Strip>Nothing selected</Strip>;
	}
	if (selected.type === "folder") {
		const paths = filesUnder(index.entries, selected.path);
		const size = paths.reduce(
			(sum, path) => sum + (index.byPath.get(path)?.size ?? 0),
			0,
		);
		return (
			<Strip>
				<CopyPath path={selected.path} />
				<span>folder</span>
				<span>{formatNumber(paths.length)} files</span>
				<span>{formatSize(size)}</span>
			</Strip>
		);
	}
	const entry = index.byPath.get(selected.path);
	return (
		<Strip>
			<CopyPath path={selected.path} />
			{entry && <span>{formatSize(entry.size)}</span>}
			{entry && <span>{kindMeta[entry.kind].label}</span>}
			<Head path={selected.path} />
			{checkedCount > 1 && (
				<span className="text-sky-400">{checkedCount} selected</span>
			)}
		</Strip>
	);
}

function Strip({ children }: { children: React.ReactNode }) {
	return (
		<footer className="flex h-7 shrink-0 items-center gap-4 border-t border-neutral-800 bg-neutral-900 px-3 text-xs text-neutral-400">
			{children}
		</footer>
	);
}
