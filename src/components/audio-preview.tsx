import { useState } from "react";
import { entryUrl } from "../lib/api";
import { InlineError } from "./status-text";

export function AudioPreview({ path }: { path: string }) {
	const [failed, setFailed] = useState(false);
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
			{/* biome-ignore lint/a11y/useMediaCaption: raw game audio has no captions */}
			<audio
				controls
				src={entryUrl(path)}
				onError={() => setFailed(true)}
				className="w-full max-w-xl"
			/>
			{failed && <InlineError>Audio failed to load or decode.</InlineError>}
		</div>
	);
}
