import { Search, X } from "lucide-react";

type Props = { value: string; onChange: (value: string) => void };

export function SearchBox({ value, onChange }: Props) {
	return (
		<div className="relative">
			<Search className="absolute top-1.5 left-2 size-3.5 text-neutral-500" />
			<input
				value={value}
				onChange={(event) => onChange(event.target.value)}
				placeholder="Search paths"
				spellCheck={false}
				className="h-7 w-full rounded border border-neutral-800 bg-neutral-900 pr-6 pl-7 text-xs text-neutral-200 outline-none placeholder:text-neutral-600 focus:border-neutral-600"
			/>
			{value && (
				<button
					type="button"
					aria-label="Clear search"
					onClick={() => onChange("")}
					className="absolute top-1.5 right-1.5 text-neutral-500 hover:text-neutral-200"
				>
					<X className="size-3.5" />
				</button>
			)}
		</div>
	);
}
