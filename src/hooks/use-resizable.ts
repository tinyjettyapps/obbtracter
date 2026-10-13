import { type PointerEvent, useCallback, useRef, useState } from "react";

const readStored = (key: string, fallback: number) => {
	try {
		const value = Number(localStorage.getItem(key));
		return value > 0 ? value : fallback;
	} catch {
		return fallback;
	}
};

export const useResizable = (
	storageKey: string,
	initial: number,
	min: number,
	max: number,
) => {
	const [width, setWidth] = useState(() => readStored(storageKey, initial));
	const drag = useRef<{ startX: number; startWidth: number } | null>(null);

	const onPointerDown = useCallback(
		(event: PointerEvent<HTMLElement>) => {
			event.currentTarget.setPointerCapture(event.pointerId);
			drag.current = { startX: event.clientX, startWidth: width };
		},
		[width],
	);

	const onPointerMove = useCallback(
		(event: PointerEvent<HTMLElement>) => {
			if (drag.current) {
				const next =
					drag.current.startWidth + event.clientX - drag.current.startX;
				setWidth(Math.min(max, Math.max(min, next)));
			}
		},
		[min, max],
	);

	const onPointerUp = useCallback(
		(event: PointerEvent<HTMLElement>) => {
			event.currentTarget.releasePointerCapture(event.pointerId);
			drag.current = null;
			try {
				localStorage.setItem(storageKey, String(width));
			} catch {
				// storage unavailable; width stays session-only
			}
		},
		[storageKey, width],
	);

	return { width, handlers: { onPointerDown, onPointerMove, onPointerUp } };
};
