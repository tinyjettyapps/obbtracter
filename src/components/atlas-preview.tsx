import { useMemo, useState } from "react";
import { useDecoded } from "../hooks/use-entry-data";
import type { Atlas } from "../lib/api-types";
import { AtlasImage, type IndexedSprite } from "./atlas-image";
import { AtlasSpriteList } from "./atlas-sprite-list";
import { HexPreview } from "./hex-preview";
import { barButton, Loading, PaneBar } from "./status-text";

const isAtlas = (data: unknown): data is Atlas =>
	typeof data === "object" &&
	data !== null &&
	Array.isArray((data as Atlas).sprites);

export function AtlasPreview({ path }: { path: string }) {
	const { data, error, loading } = useDecoded<Atlas>(path);
	if (loading) {
		return <Loading />;
	}
	if (error || !isAtlas(data)) {
		return (
			<HexPreview
				path={path}
				notice={
					error
						? `Atlas decode failed: ${error}`
						: "No decoded atlas available."
				}
			/>
		);
	}
	return <AtlasView path={path} atlas={data} />;
}

function AtlasView({ path, atlas }: { path: string; atlas: Atlas }) {
	const [hover, setHover] = useState<number | null>(null);
	const [active, setActive] = useState<number | null>(null);
	const [showAll, setShowAll] = useState(false);
	const [fit, setFit] = useState(true);

	const indexed = useMemo<IndexedSprite[]>(
		() => atlas.sprites.map((sprite, index) => ({ sprite, index })),
		[atlas],
	);
	const groups = useMemo(() => {
		const byImage = new Map<string, IndexedSprite[]>();
		for (const item of indexed) {
			const list = byImage.get(item.sprite.image);
			if (list) {
				list.push(item);
			} else {
				byImage.set(item.sprite.image, [item]);
			}
		}
		return [...byImage];
	}, [indexed]);

	const select = (index: number) =>
		setActive((prev) => (prev === index ? null : index));

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<PaneBar>
				<button
					type="button"
					className={barButton}
					onClick={() => setShowAll(!showAll)}
				>
					{showAll ? "Hide rects" : "Show all rects"}
				</button>
				<button
					type="button"
					className={barButton}
					onClick={() => setFit(!fit)}
				>
					{fit ? "1:1" : "Fit"}
				</button>
				<span>{atlas.sprites.length} sprites</span>
			</PaneBar>
			<div className="flex min-h-0 flex-1">
				<div className="min-w-0 flex-1 overflow-auto p-3">
					{groups.map(([image, sprites]) => (
						<AtlasImage
							key={image}
							owner={path}
							image={image}
							sprites={sprites}
							highlight={hover ?? active}
							showAll={showAll}
							fit={fit}
							onHover={setHover}
							onSelect={select}
						/>
					))}
				</div>
				<AtlasSpriteList
					sprites={indexed}
					active={active}
					highlight={hover ?? active}
					onHover={setHover}
					onSelect={select}
				/>
			</div>
		</div>
	);
}
