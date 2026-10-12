import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useEffect } from "react";

export const useDropOpen = (onPath: (path: string) => void) => {
	useEffect(() => {
		let disposed = false;
		let unlisten: (() => void) | undefined;
		const subscribe = async () => {
			try {
				const off = await getCurrentWebview().onDragDropEvent((event) => {
					if (event.payload.type === "drop" && event.payload.paths[0]) {
						onPath(event.payload.paths[0]);
					}
				});
				if (disposed) {
					off();
				} else {
					unlisten = off;
				}
			} catch {
				// not running inside Tauri
			}
		};
		subscribe();
		return () => {
			disposed = true;
			unlisten?.();
		};
	}, [onPath]);
};
