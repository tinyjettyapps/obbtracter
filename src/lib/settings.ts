import type { ExtractOptions } from "./api-types";

export type Settings = { conversions: ExtractOptions };

type ConversionRule = {
	key: keyof ExtractOptions;
	label: string;
	from: string;
	to: string;
	detail: string;
};

/** What extraction can convert; previews always use the converted form. */
export const conversionRules: readonly ConversionRule[] = [
	{
		key: "tiffToPng",
		label: "TIFF to PNG",
		from: "tiff",
		to: "png",
		detail:
			"Lossless re-encode. Most image viewers and editors cannot open these TIFFs.",
	},
	{
		key: "audioToWav",
		label: "Audio to WAV",
		from: "ogg, aac, mp3, m4a, wav",
		to: "wav",
		detail:
			"Decoded to 16-bit PCM. Also fixes mislabelled files such as .caf (Ogg) and .dta (AAC).",
	},
	{
		key: "gunzip",
		label: "Unpack gzip",
		from: "json.gz, gz",
		to: "json / raw",
		detail: "Decompressed and written without the .gz suffix.",
	},
];

export const DEFAULT_SETTINGS: Settings = {
	conversions: { tiffToPng: true, audioToWav: true, gunzip: true },
};

const STORAGE_KEY = "obbtracter:settings";

export const loadSettings = (): Settings => {
	try {
		const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
		return {
			conversions: { ...DEFAULT_SETTINGS.conversions, ...stored?.conversions },
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
};

export const saveSettings = (settings: Settings) =>
	localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
