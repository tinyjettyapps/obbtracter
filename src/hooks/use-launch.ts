import { useEffect, useRef } from "react";
import { launch } from "../lib/api";

/** Opens the source (and selects the entry) given at startup, once. */
export const useLaunch = (
	openPath: (path: string) => Promise<boolean>,
	selectFile: (path: string, additive: boolean) => void,
) => {
	const done = useRef(false);
	useEffect(() => {
		if (done.current) {
			return;
		}
		done.current = true;
		launch()
			.then(async ({ source, entry }) => {
				if (source && (await openPath(source)) && entry) {
					selectFile(entry, false);
				}
			})
			.catch(() => undefined);
	}, [openPath, selectFile]);
};
