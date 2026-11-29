import {
	getIdentifier,
	getName,
	getTauriVersion,
	getVersion,
} from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { FileArchive } from "lucide-react";
import { useAsync } from "../hooks/use-async";

const REPO = "https://github.com/tinyjettyapps/obbtracter";

const loadInfo = async () => {
	const [name, version, tauri, identifier] = await Promise.all([
		getName(),
		getVersion(),
		getTauriVersion(),
		getIdentifier(),
	]);
	return { name, version, tauri, identifier };
};

const FACTS: [string, string][] = [
	["Opens", ".obb, .apk, .zip, .7z, folders"],
	["Previews", "images, audio, JSON, text, hex, sprite atlases, string tables"],
	["Converts", "TIFF to PNG, audio to WAV, gzip unpacking"],
];

export function AboutPanel() {
	const { data } = useAsync(loadInfo);
	return (
		<section className="space-y-4">
			<div className="flex items-center gap-3">
				<div className="flex size-12 items-center justify-center rounded-xl bg-sky-950 ring-1 ring-sky-800">
					<FileArchive className="size-6 text-sky-300" />
				</div>
				<div>
					<h2 className="text-base font-semibold text-neutral-100">
						{data?.name ?? "Obbtracter"}
					</h2>
					<p className="text-xs text-neutral-500">
						Version {data?.version ?? "-"}
						{data && ` (Tauri ${data.tauri})`}
					</p>
				</div>
			</div>
			<p className="text-xs text-neutral-400">
				Browse, preview and extract the contents of Android OBB expansion files,
				APKs, zip and 7z archives, or plain folders.
			</p>
			<dl className="grid grid-cols-[80px_1fr] gap-x-3 gap-y-1.5 text-xs">
				{FACTS.map(([term, value]) => (
					<div key={term} className="contents">
						<dt className="text-neutral-500">{term}</dt>
						<dd className="text-neutral-300">{value}</dd>
					</div>
				))}
				<dt className="text-neutral-500">Identifier</dt>
				<dd className="font-mono text-neutral-300">
					{data?.identifier ?? "-"}
				</dd>
			</dl>
			<div className="flex items-center gap-3 border-t border-neutral-800 pt-3 text-xs">
				<button
					type="button"
					onClick={() => openUrl(REPO)}
					className="text-sky-400 hover:text-sky-300"
				>
					GitHub
				</button>
				<button
					type="button"
					onClick={() => openUrl(`${REPO}/issues`)}
					className="text-sky-400 hover:text-sky-300"
				>
					Report an issue
				</button>
				<span className="ml-auto text-neutral-600">tinyjetty</span>
			</div>
		</section>
	);
}
