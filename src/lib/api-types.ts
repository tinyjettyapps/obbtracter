/** Mirrors crates/obb-assets/src/model.rs. */
export type Kind =
	| "png"
	| "jpeg"
	| "gif"
	| "tiff"
	| "ogg"
	| "aac"
	| "mp3"
	| "wav"
	| "m4a"
	| "json"
	| "json-gz"
	| "gzip"
	| "xml"
	| "text"
	| "string-table"
	| "atlas"
	| "animation"
	| "kapd"
	| "font"
	| "unknown";

export type EntryMeta = {
	path: string;
	size: number;
	kind: Kind;
};

export type SourceFormat = "zip" | "seven-zip" | "dir";

export type SourceSummary = {
	name: string;
	path: string;
	format: SourceFormat;
	entries: number;
	totalSize: number;
};

/** Decoded `text__*.bin` (crates/obb-assets/src/formats/strings.rs). */
export type StringTable = {
	entries: { key: string; value: string }[];
};

/** Decoded `.xic` (crates/obb-assets/src/formats/atlas.rs). */
export type Atlas = {
	sprites: {
		name: string;
		image: string;
		x: number;
		y: number;
		w: number;
		h: number;
	}[];
};

/** Mirrors `ExtractOptions` in crates/obb-assets/src/convert/mod.rs. */
export type ExtractOptions = {
	tiffToPng: boolean;
	audioToWav: boolean;
	gunzip: boolean;
};
