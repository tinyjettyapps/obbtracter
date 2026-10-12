import {
	Box,
	File,
	FileArchive,
	FileCode,
	FileJson,
	FileText,
	Film,
	Grid2x2,
	Image as ImageIcon,
	type LucideIcon,
	Music,
	Table2,
	Type,
} from "lucide-react";
import type { Kind } from "./api-types";

type KindMeta = { label: string; icon: LucideIcon; tone: string };

export const kindMeta: Record<Kind, KindMeta> = {
	png: { label: "png", icon: ImageIcon, tone: "text-emerald-400" },
	jpeg: { label: "jpeg", icon: ImageIcon, tone: "text-emerald-400" },
	gif: { label: "gif", icon: ImageIcon, tone: "text-emerald-400" },
	tiff: { label: "tiff", icon: ImageIcon, tone: "text-teal-400" },
	ogg: { label: "ogg", icon: Music, tone: "text-fuchsia-400" },
	aac: { label: "aac", icon: Music, tone: "text-fuchsia-400" },
	mp3: { label: "mp3", icon: Music, tone: "text-fuchsia-400" },
	wav: { label: "wav", icon: Music, tone: "text-fuchsia-400" },
	m4a: { label: "m4a", icon: Music, tone: "text-fuchsia-400" },
	json: { label: "json", icon: FileJson, tone: "text-amber-400" },
	"json-gz": { label: "json.gz", icon: FileJson, tone: "text-amber-500" },
	gzip: { label: "gzip", icon: FileArchive, tone: "text-neutral-400" },
	xml: { label: "xml", icon: FileCode, tone: "text-orange-400" },
	text: { label: "text", icon: FileText, tone: "text-neutral-300" },
	"string-table": { label: "strings", icon: Table2, tone: "text-sky-400" },
	atlas: { label: "atlas", icon: Grid2x2, tone: "text-violet-400" },
	animation: { label: "anim", icon: Film, tone: "text-rose-400" },
	kapd: { label: "kapd", icon: Box, tone: "text-cyan-400" },
	font: { label: "font", icon: Type, tone: "text-yellow-400" },
	unknown: { label: "unknown", icon: File, tone: "text-neutral-500" },
};

export const imageKinds: ReadonlySet<Kind> = new Set<Kind>([
	"png",
	"jpeg",
	"gif",
	"tiff",
]);

export const isImageKind = (kind: Kind) => imageKinds.has(kind);

type KindGroup = {
	label: string;
	icon: LucideIcon;
	tone: string;
	kinds: readonly Kind[];
};

/** Chip groups for picking a whole media type at once. */
export const kindGroups: readonly KindGroup[] = [
	{
		label: "Images",
		icon: ImageIcon,
		tone: "text-emerald-400",
		kinds: [...imageKinds],
	},
	{
		label: "Audio",
		icon: Music,
		tone: "text-fuchsia-400",
		kinds: ["ogg", "aac", "mp3", "wav", "m4a"],
	},
	{
		label: "Text",
		icon: FileText,
		tone: "text-amber-400",
		kinds: ["json", "json-gz", "xml", "text", "string-table"],
	},
];
