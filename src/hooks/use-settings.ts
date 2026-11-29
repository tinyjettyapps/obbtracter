import { useCallback, useEffect, useState } from "react";
import type { ExtractOptions } from "../lib/api-types";
import { loadSettings, type Settings, saveSettings } from "../lib/settings";

export const useSettings = () => {
	const [settings, setSettings] = useState<Settings>(loadSettings);

	useEffect(() => saveSettings(settings), [settings]);

	const setConversion = useCallback(
		(key: keyof ExtractOptions, on: boolean) =>
			setSettings((prev) => ({
				...prev,
				conversions: { ...prev.conversions, [key]: on },
			})),
		[],
	);

	return { settings, setConversion };
};
