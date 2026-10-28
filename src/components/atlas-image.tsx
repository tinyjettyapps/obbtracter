import clsx from "clsx";
import { useState } from "react";
import { entryUrl } from "../lib/api";
import type { Atlas } from "../lib/api-types";
import { resolveImage, useEntryIndex } from "../lib/entry-index";

export type AtlasSprite = Atlas["sprites"][number];
export type IndexedSprite = { sprite: AtlasSprite; index: number };

type Props = {
	owner: string;
	image: string;
	sprites: IndexedSprite[];
	highlight: number | null;
	showAll: boolean;
	fit: boolean;
	onHover: (index: number | null) => void;
	onSelect: (index: number) => void;
};

export function AtlasImage({
	owner,
	image,
	sprites,
	highlight,
	showAll,
	fit,
	onHover,
	onSelect,
}: Props) {
	const entries = useEntryIndex();
	const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
	const resolved = resolveImage(entries, owner, image);

	return (
		<section className="mb-4">
			<div className="mb-1 flex items-center gap-2 text-xs text-neutral-400">
				<span className="font-mono">{image}</span>
				{natural && (
					<span className="text-neutral-600">
						{natural.w} x {natural.h}
					</span>
				)}
				<span className="text-neutral-600">{sprites.length} sprites</span>
			</div>
			{resolved === null ? (
				<div className="rounded border border-dashed border-neutral-700 p-3 text-xs text-neutral-500">
					Image not found: {image}
				</div>
			) : (
				<div
					className={clsx(
						"checkerboard relative inline-block",
						fit && "max-w-full",
					)}
				>
					<img
						src={entryUrl(resolved)}
						alt={image}
						onLoad={(event) =>
							setNatural({
								w: event.currentTarget.naturalWidth,
								h: event.currentTarget.naturalHeight,
							})
						}
						className={clsx("block", fit ? "h-auto max-w-full" : "max-w-none")}
					/>
					{natural &&
						sprites.map(({ sprite, index }) => (
							<button
								key={index}
								type="button"
								title={sprite.name}
								aria-label={sprite.name}
								onMouseEnter={() => onHover(index)}
								onMouseLeave={() => onHover(null)}
								onClick={() => onSelect(index)}
								className={clsx(
									"absolute box-border border",
									highlight === index
										? "z-10 border-2 border-sky-400 bg-sky-400/25"
										: showAll
											? "border-amber-400/50 hover:border-sky-400"
											: "border-transparent hover:border-sky-400",
								)}
								style={{
									left: `${(sprite.x / natural.w) * 100}%`,
									top: `${(sprite.y / natural.h) * 100}%`,
									width: `${(sprite.w / natural.w) * 100}%`,
									height: `${(sprite.h / natural.h) * 100}%`,
								}}
							/>
						))}
				</div>
			)}
		</section>
	);
}
