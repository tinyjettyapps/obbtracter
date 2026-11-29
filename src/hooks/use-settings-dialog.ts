import { useCallback, useEffect, useState } from "react";

export type SettingsTab = "settings" | "about";

/** Open state for the settings dialog; Cmd/Ctrl+, opens it. */
export const useSettingsDialog = () => {
	const [tab, setTab] = useState<SettingsTab | null>(null);

	const show = useCallback((next: SettingsTab) => setTab(next), []);
	const close = useCallback(() => setTab(null), []);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key === ",") {
				event.preventDefault();
				setTab("settings");
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	return { tab, show, close };
};
