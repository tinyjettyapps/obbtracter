import { useVirtualizer } from "@tanstack/react-virtual";
import {
	type KeyboardEventHandler,
	type ReactNode,
	useEffect,
	useRef,
} from "react";

type Props = {
	count: number;
	estimateSize: number;
	renderRow: (index: number) => ReactNode;
	getKey?: (index: number) => string | number;
	scrollToIndex?: number | null;
	onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
	className?: string;
};

export function VirtualList({
	count,
	estimateSize,
	renderRow,
	getKey,
	scrollToIndex,
	onKeyDown,
	className,
}: Props) {
	const parentRef = useRef<HTMLDivElement>(null);
	const virtualizer = useVirtualizer({
		count,
		getScrollElement: () => parentRef.current,
		estimateSize: () => estimateSize,
		getItemKey: getKey,
		overscan: 12,
	});

	useEffect(() => {
		if (scrollToIndex != null && scrollToIndex >= 0) {
			virtualizer.scrollToIndex(scrollToIndex, { align: "auto" });
		}
	}, [scrollToIndex, virtualizer]);

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: keyboard handler only attached for the focusable tree
		<div
			ref={parentRef}
			onKeyDown={onKeyDown}
			tabIndex={onKeyDown ? 0 : undefined}
			className={className}
		>
			<div
				className="relative w-full"
				style={{ height: virtualizer.getTotalSize() }}
			>
				{virtualizer.getVirtualItems().map((item) => (
					<div
						key={item.key}
						ref={virtualizer.measureElement}
						data-index={item.index}
						className="absolute top-0 left-0 w-full"
						style={{ transform: `translateY(${item.start}px)` }}
					>
						{renderRow(item.index)}
					</div>
				))}
			</div>
		</div>
	);
}
