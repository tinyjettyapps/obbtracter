import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { EntryMeta, ExtractOptions, SourceSummary } from "./api-types";

export const openSource = (path: string) =>
	invoke<SourceSummary>("open_source", { path });

/** Source and entry given on the command line or via OBB_OPEN / OBB_SELECT. */
export const launch = () =>
	invoke<{ source: string | null; entry: string | null }>("launch");

export const listEntries = () => invoke<EntryMeta[]>("list_entries");

/** Text content; json.gz arrives gunzipped. */
export const readText = (path: string) => invoke<string>("read_text", { path });

export const readHead = async (path: string, len: number) =>
	new Uint8Array(await invoke<number[]>("read_head", { path, len }));

/** Structured decode for Disney formats, null when the kind has none. */
export const decodeEntry = <T>(path: string) =>
	invoke<T | null>("decode_entry", { path });

export const extract = (
	paths: string[],
	dest: string,
	options: ExtractOptions,
) => invoke<number>("extract", { paths, dest, options });

/** URL serving the entry in web form (TIFF as PNG, audio as WAV). */
export const entryUrl = (path: string) => convertFileSrc(path, "obb");
