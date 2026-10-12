import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export function Loading() {
	return <div className="p-3 text-xs text-neutral-500">Loading...</div>;
}

export function InlineError({ children }: { children: ReactNode }) {
	return (
		<div className="m-3 flex items-start gap-2 rounded border border-red-900/60 bg-red-950/30 p-2 text-xs text-red-300">
			<AlertCircle className="mt-px size-3.5 shrink-0" />
			<span className="min-w-0 break-words">{children}</span>
		</div>
	);
}

export function Notice({ children }: { children: ReactNode }) {
	return (
		<div className="border-b border-amber-900/50 bg-amber-950/20 px-3 py-1 text-xs text-amber-300">
			{children}
		</div>
	);
}

export function PaneBar({ children }: { children: ReactNode }) {
	return (
		<div className="flex h-8 shrink-0 items-center gap-2 border-b border-neutral-800 px-3 text-xs text-neutral-400">
			{children}
		</div>
	);
}

export const barButton =
	"inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-neutral-700 px-2 text-xs text-neutral-300 hover:bg-neutral-800 disabled:opacity-40";
