import { useMemo, useState } from "react";
import { useText } from "../hooks/use-entry-data";
import { JsonNode } from "./json-tree";
import {
	barButton,
	InlineError,
	Loading,
	Notice,
	PaneBar,
} from "./status-text";
import { TextPreview } from "./text-preview";

type Parsed = { ok: true; value: unknown } | { ok: false };

const parse = (text: string): Parsed => {
	try {
		return { ok: true, value: JSON.parse(text) };
	} catch {
		return { ok: false };
	}
};

export function JsonPreview({ path }: { path: string }) {
	const { data, error, loading } = useText(path);
	const parsed = useMemo(
		() => (data === undefined ? null : parse(data)),
		[data],
	);
	const [view, setView] = useState({ openDepth: 1, epoch: 0 });

	if (loading) {
		return <Loading />;
	}
	if (error) {
		return <InlineError>{error}</InlineError>;
	}
	if (!parsed?.ok) {
		return (
			<div className="flex min-h-0 flex-1 flex-col">
				<Notice>Not valid JSON, showing raw text.</Notice>
				<TextPreview path={path} />
			</div>
		);
	}

	const setDepth = (openDepth: number) =>
		setView((prev) => ({ openDepth, epoch: prev.epoch + 1 }));

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<PaneBar>
				<button
					type="button"
					className={barButton}
					onClick={() => setDepth(Number.POSITIVE_INFINITY)}
				>
					Expand all
				</button>
				<button type="button" className={barButton} onClick={() => setDepth(1)}>
					Collapse
				</button>
			</PaneBar>
			<div className="min-h-0 flex-1 overflow-auto p-3 font-mono text-xs leading-5 select-text">
				<JsonNode
					key={view.epoch}
					value={parsed.value}
					depth={0}
					openDepth={view.openDepth}
				/>
			</div>
		</div>
	);
}
