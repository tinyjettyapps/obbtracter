import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { SettingsTab } from "../hooks/use-settings-dialog";
import type { ExtractOptions } from "../lib/api-types";
import type { Settings } from "../lib/settings";
import { AboutPanel } from "./about-panel";
import { ConversionSettings } from "./conversion-settings";

type Props = {
	tab: SettingsTab | null;
	onTab: (tab: SettingsTab) => void;
	onClose: () => void;
	settings: Settings;
	onConversion: (key: keyof ExtractOptions, on: boolean) => void;
};

const TABS: { id: SettingsTab; label: string }[] = [
	{ id: "settings", label: "Settings" },
	{ id: "about", label: "About" },
];

export function SettingsDialog({
	tab,
	onTab,
	onClose,
	settings,
	onConversion,
}: Props) {
	const ref = useRef<HTMLDialogElement>(null);
	const open = tab !== null;

	useEffect(() => {
		const dialog = ref.current;
		if (open && !dialog?.open) {
			dialog?.showModal();
		}
		if (!open && dialog?.open) {
			dialog.close();
		}
	}, [open]);

	/** Backdrop clicks land on the dialog element itself; Escape is handled natively. */
	useEffect(() => {
		const dialog = ref.current;
		const onClick = (event: MouseEvent) => {
			if (event.target === dialog) {
				onClose();
			}
		};
		dialog?.addEventListener("click", onClick);
		return () => dialog?.removeEventListener("click", onClick);
	}, [onClose]);

	return (
		<dialog
			ref={ref}
			onClose={onClose}
			className="m-auto w-[560px] max-w-[calc(100vw-2rem)] rounded-lg border border-neutral-800 bg-neutral-900 p-0 text-neutral-200 shadow-2xl backdrop:bg-black/60"
		>
			<header className="flex items-center gap-1 border-b border-neutral-800 px-3 py-2">
				{TABS.map(({ id, label }) => (
					<button
						key={id}
						type="button"
						onClick={() => onTab(id)}
						aria-pressed={tab === id}
						className={clsx(
							"rounded px-2.5 py-1 text-xs",
							tab === id
								? "bg-neutral-800 text-white"
								: "text-neutral-400 hover:text-neutral-200",
						)}
					>
						{label}
					</button>
				))}
				<button
					type="button"
					onClick={onClose}
					aria-label="Close"
					className="ml-auto rounded p-1 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200"
				>
					<X className="size-3.5" />
				</button>
			</header>
			<div className="max-h-[70vh] overflow-auto p-4">
				{tab === "settings" && (
					<ConversionSettings
						options={settings.conversions}
						onChange={onConversion}
					/>
				)}
				{tab === "about" && <AboutPanel />}
			</div>
		</dialog>
	);
}
