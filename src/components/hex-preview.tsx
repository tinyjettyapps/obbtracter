import { useHead } from "../hooks/use-entry-data";
import { formatSize } from "../lib/format";
import { HexDump } from "./hex-dump";
import { InlineError, Loading, Notice, PaneBar } from "./status-text";

const HEAD_LENGTH = 4096;

type Props = { path: string; notice?: string };

export function HexPreview({ path, notice }: Props) {
	const { data, error, loading } = useHead(path, HEAD_LENGTH);
	return (
		<div className="flex min-h-0 flex-1 flex-col">
			{notice && <Notice>{notice}</Notice>}
			<PaneBar>First {formatSize(HEAD_LENGTH)} (hex)</PaneBar>
			<div className="min-h-0 flex-1 overflow-auto">
				{loading && <Loading />}
				{error && <InlineError>{error}</InlineError>}
				{data && <HexDump bytes={data} />}
			</div>
		</div>
	);
}
