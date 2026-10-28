import { ChevronDown, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

const PAGE = 100;

type Props = {
	label?: string;
	value: unknown;
	depth: number;
	openDepth: number;
};

function Primitive({ value }: { value: unknown }) {
	switch (typeof value) {
		case "string":
			return (
				<span className="text-emerald-300 break-all">
					{JSON.stringify(value)}
				</span>
			);
		case "number":
			return <span className="text-sky-300">{String(value)}</span>;
		case "boolean":
			return <span className="text-amber-300">{String(value)}</span>;
		default:
			return <span className="text-neutral-500">null</span>;
	}
}

const Label = ({ text }: { text?: string }) =>
	text === undefined ? null : <span className="text-violet-300">{text}: </span>;

export function JsonNode({ label, value, depth, openDepth }: Props) {
	const [open, setOpen] = useState(depth < openDepth);
	const [limit, setLimit] = useState(PAGE);
	const container = typeof value === "object" && value !== null;
	const entries = useMemo(() => {
		if (!container) {
			return [];
		}
		return Array.isArray(value)
			? value.map((item, i) => [String(i), item] as const)
			: Object.entries(value);
	}, [container, value]);

	if (!container) {
		return (
			<div className="pl-4">
				<Label text={label} />
				<Primitive value={value} />
			</div>
		);
	}

	const isArray = Array.isArray(value);
	const Chevron = open ? ChevronDown : ChevronRight;
	return (
		<div>
			<button
				type="button"
				onClick={() => setOpen(!open)}
				className="flex items-center gap-0.5 hover:bg-neutral-900"
			>
				<Chevron className="size-3 text-neutral-500" />
				<Label text={label} />
				<span className="text-neutral-500">
					{isArray ? `[${entries.length}]` : `{${entries.length}}`}
				</span>
			</button>
			{open && (
				<div className="ml-1.5 border-l border-neutral-800 pl-1.5">
					{entries.slice(0, limit).map(([key, child]) => (
						<JsonNode
							key={key}
							label={key}
							value={child}
							depth={depth + 1}
							openDepth={openDepth}
						/>
					))}
					{entries.length > limit && (
						<button
							type="button"
							onClick={() => setLimit(limit + PAGE)}
							className="pl-4 text-sky-400 hover:underline"
						>
							Show {Math.min(PAGE, entries.length - limit)} more of{" "}
							{entries.length - limit}
						</button>
					)}
				</div>
			)}
		</div>
	);
}
