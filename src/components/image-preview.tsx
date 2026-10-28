import clsx from "clsx";
import { Maximize2, Minimize2 } from "lucide-react";
import { useState } from "react";
import { entryUrl } from "../lib/api";
import { barButton, InlineError, PaneBar } from "./status-text";

export function ImagePreview({ path }: { path: string }) {
	const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
	const [fit, setFit] = useState(true);
	const [failed, setFailed] = useState(false);

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<PaneBar>
				<button
					type="button"
					className={barButton}
					onClick={() => setFit(!fit)}
				>
					{fit ? (
						<Maximize2 className="size-3.5" />
					) : (
						<Minimize2 className="size-3.5" />
					)}
					{fit ? "1:1" : "Fit"}
				</button>
				{natural && (
					<span>
						{natural.w} x {natural.h}
					</span>
				)}
			</PaneBar>
			{failed && <InlineError>Image failed to load.</InlineError>}
			<div
				className={clsx(
					"checkerboard min-h-0 flex-1",
					fit
						? "flex items-center justify-center overflow-hidden p-2"
						: "overflow-auto",
				)}
			>
				<img
					src={entryUrl(path)}
					alt={path}
					onLoad={(event) =>
						setNatural({
							w: event.currentTarget.naturalWidth,
							h: event.currentTarget.naturalHeight,
						})
					}
					onError={() => setFailed(true)}
					className={clsx(
						fit ? "max-h-full max-w-full object-contain" : "max-w-none",
					)}
				/>
			</div>
		</div>
	);
}
