import type { Selection } from "../hooks/use-selection";
import { useEntryIndex } from "../lib/entry-index";
import { AtlasPreview } from "./atlas-preview";
import { AudioPreview } from "./audio-preview";
import { ErrorBoundary } from "./error-boundary";
import { GalleryView } from "./gallery-view";
import { HexPreview } from "./hex-preview";
import { ImagePreview } from "./image-preview";
import { JsonPreview } from "./json-preview";
import { StringTablePreview } from "./string-table-preview";
import { TextPreview } from "./text-preview";

type Props = { selected: Selection; onSelectFile: (path: string) => void };

function FilePreview({ path }: { path: string }) {
	const entry = useEntryIndex().byPath.get(path);
	if (!entry) {
		return null;
	}
	switch (entry.kind) {
		case "png":
		case "jpeg":
		case "gif":
		case "tiff":
			return <ImagePreview path={path} />;
		case "ogg":
		case "aac":
		case "mp3":
		case "wav":
		case "m4a":
			return <AudioPreview path={path} />;
		case "json":
		case "json-gz":
			return <JsonPreview path={path} />;
		case "xml":
		case "text":
			return <TextPreview path={path} />;
		case "string-table":
			return <StringTablePreview path={path} />;
		case "atlas":
			return <AtlasPreview path={path} />;
		case "animation":
		case "kapd":
		case "font":
		case "gzip":
		case "unknown":
			return <HexPreview path={path} />;
	}
}

export function Preview({ selected, onSelectFile }: Props) {
	if (!selected) {
		return (
			<div className="flex flex-1 items-center justify-center text-xs text-neutral-600">
				Select a file or folder
			</div>
		);
	}
	return (
		<ErrorBoundary key={`${selected.type}:${selected.path}`}>
			{selected.type === "folder" ? (
				<GalleryView folder={selected.path} onSelect={onSelectFile} />
			) : (
				<FilePreview path={selected.path} />
			)}
		</ErrorBoundary>
	);
}
