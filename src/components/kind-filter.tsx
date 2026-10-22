import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import type { Kind } from "../lib/api-types";
import { formatNumber } from "../lib/format";
import { kindGroups, kindMeta } from "../lib/kinds";

type Props = {
	counts: ReadonlyMap<Kind, number>;
	active: ReadonlySet<Kind>;
	onToggle: (kind: Kind) => void;
	onToggleGroup: (kinds: readonly Kind[]) => void;
};

type ChipProps = {
	icon: LucideIcon;
	tone: string;
	label: string;
	count: number;
	pressed: boolean;
	onClick: () => void;
};

function Chip({ icon: Icon, tone, label, count, pressed, onClick }: ChipProps) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={pressed}
			className={clsx(
				"inline-flex h-5 items-center gap-1 rounded-full border px-1.5 text-[11px]",
				pressed
					? "border-sky-600 bg-sky-950/60 text-sky-200"
					: "border-neutral-800 text-neutral-400 hover:bg-neutral-900",
			)}
		>
			<Icon className={clsx("size-3", tone)} />
			{label}
			<span className="text-neutral-500">{formatNumber(count)}</span>
		</button>
	);
}

export function KindFilter({ counts, active, onToggle, onToggleGroup }: Props) {
	const kinds = [...counts.keys()].sort(
		(a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0),
	);
	const groups = kindGroups
		.map((group) => ({
			...group,
			present: group.kinds.filter((kind) => counts.has(kind)),
		}))
		.filter((group) => group.present.length > 0);

	return (
		<div className="space-y-1">
			<div className="flex flex-wrap gap-1">
				{groups.map((group) => (
					<Chip
						key={group.label}
						icon={group.icon}
						tone={group.tone}
						label={group.label}
						count={group.present.reduce(
							(sum, kind) => sum + (counts.get(kind) ?? 0),
							0,
						)}
						pressed={group.present.every((kind) => active.has(kind))}
						onClick={() => onToggleGroup(group.present)}
					/>
				))}
			</div>
			<div className="flex flex-wrap gap-1">
				{kinds.map((kind) => (
					<Chip
						key={kind}
						{...kindMeta[kind]}
						count={counts.get(kind) ?? 0}
						pressed={active.has(kind)}
						onClick={() => onToggle(kind)}
					/>
				))}
			</div>
		</div>
	);
}
