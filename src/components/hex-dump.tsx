import { formatDump } from "../lib/format";

export function HexDump({ bytes }: { bytes: Uint8Array }) {
	return (
		<pre className="p-3 font-mono text-xs leading-5 text-neutral-300 select-text">
			{formatDump(bytes)}
		</pre>
	);
}
