import { useText } from "../hooks/use-entry-data";
import { formatNumber } from "../lib/format";
import { InlineError, Loading, Notice } from "./status-text";

const MAX_CHARS = 200_000;

export function TextPreview({ path }: { path: string }) {
	const { data, error, loading } = useText(path);
	return (
		<div className="flex min-h-0 flex-1 flex-col">
			{data && data.length > MAX_CHARS && (
				<Notice>
					Showing first {formatNumber(MAX_CHARS)} of {formatNumber(data.length)}{" "}
					characters.
				</Notice>
			)}
			<div className="min-h-0 flex-1 overflow-auto">
				{loading && <Loading />}
				{error && <InlineError>{error}</InlineError>}
				{data !== undefined && (
					<pre className="p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-all text-neutral-300 select-text">
						{data.slice(0, MAX_CHARS)}
					</pre>
				)}
			</div>
		</div>
	);
}
