import { useEffect, useState } from "react";
import { formatError } from "../lib/format";

export type AsyncState<T> = {
	data: T | undefined;
	error: string | null;
	loading: boolean;
};

const PENDING = { data: undefined, error: null, loading: true } as const;

/** `load` must be referentially stable (useCallback) or the effect re-runs every render. */
export const useAsync = <T>(load: () => Promise<T>): AsyncState<T> => {
	const [state, setState] = useState<AsyncState<T>>(PENDING);

	useEffect(() => {
		let cancelled = false;
		setState(PENDING);
		load().then(
			(data) => {
				if (!cancelled) {
					setState({ data, error: null, loading: false });
				}
			},
			(error) => {
				if (!cancelled) {
					setState({
						data: undefined,
						error: formatError(error),
						loading: false,
					});
				}
			},
		);
		return () => {
			cancelled = true;
		};
	}, [load]);

	return state;
};
