import { useCallback, useState } from "react";

export type Selection = { type: "file" | "folder"; path: string } | null;

type State = {
	selected: Selection;
	checked: ReadonlySet<string>;
	anchor: string | null;
};

const EMPTY: ReadonlySet<string> = new Set();
const INITIAL: State = { selected: null, checked: EMPTY, anchor: null };

export const useSelection = () => {
	const [state, setState] = useState<State>(INITIAL);

	const selectFile = useCallback((path: string, additive: boolean) => {
		setState((prev) => {
			if (!additive) {
				return {
					selected: { type: "file", path },
					checked: EMPTY,
					anchor: path,
				};
			}
			const checked = new Set(prev.checked);
			if (checked.size === 0 && prev.selected?.type === "file") {
				checked.add(prev.selected.path);
			}
			if (!checked.delete(path)) {
				checked.add(path);
			}
			return { selected: { type: "file", path }, checked, anchor: path };
		});
	}, []);

	/** Shift+click: check `paths`, focus `target`, keep the anchor for the next range. */
	const selectRange = useCallback(
		(paths: readonly string[], target: string) => {
			setState((prev) => ({
				selected: { type: "file", path: target },
				checked: new Set(paths),
				anchor: prev.anchor,
			}));
		},
		[],
	);

	const selectFolder = useCallback((path: string) => {
		setState({
			selected: { type: "folder", path },
			checked: EMPTY,
			anchor: path,
		});
	}, []);

	const reset = useCallback(() => setState(INITIAL), []);

	return { ...state, selectFile, selectRange, selectFolder, reset };
};
