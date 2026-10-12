import { FileArchive, FolderOpen } from "lucide-react";
import { barButton } from "./status-text";

type Props = { onOpenFile: () => void; onOpenFolder: () => void };

export function EmptyState({ onOpenFile, onOpenFolder }: Props) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-3 text-neutral-500">
			<FileArchive className="size-10 text-neutral-700" />
			<p className="text-sm">Open a file to start</p>
			<p className="text-xs text-neutral-600">
				OBB, zip, apk, 7z, or a folder. You can also drop one onto the window.
			</p>
			<div className="flex gap-2">
				<button type="button" className={barButton} onClick={onOpenFile}>
					<FileArchive className="size-3.5" />
					Open file
				</button>
				<button type="button" className={barButton} onClick={onOpenFolder}>
					<FolderOpen className="size-3.5" />
					Open folder
				</button>
			</div>
		</div>
	);
}
