import { useCallback, useState } from "react";
import { extract } from "../lib/api";
import type { ExtractOptions } from "../lib/api-types";
import { pickDirectory } from "../lib/dialogs";
import { formatError } from "../lib/format";

export type ExtractResult =
	| { type: "ok"; count: number }
	| { type: "error"; message: string }
	| null;

export const useExtract = () => {
	const [busy, setBusy] = useState(false);
	const [result, setResult] = useState<ExtractResult>(null);

	const run = useCallback(async (paths: string[], options: ExtractOptions) => {
		if (paths.length === 0) {
			return;
		}
		setBusy(true);
		setResult(null);
		try {
			const dest = await pickDirectory("Extract to");
			if (dest) {
				const count = await extract(paths, dest, options);
				setResult({ type: "ok", count });
			}
		} catch (error) {
			setResult({ type: "error", message: formatError(error) });
		} finally {
			setBusy(false);
		}
	}, []);

	return { busy, result, run };
};
