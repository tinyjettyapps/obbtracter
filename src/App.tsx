import { useCallback, useMemo } from "react";
import { DetailPanel } from "./components/detail-panel";
import { EmptyState } from "./components/empty-state";
import { Preview } from "./components/preview";
import { SettingsDialog } from "./components/settings-dialog";
import { Sidebar } from "./components/sidebar";
import { Toolbar } from "./components/toolbar";
import { useDropOpen } from "./hooks/use-drop-open";
import { useEntryFilter, useFilterState } from "./hooks/use-entry-filter";
import { useLaunch } from "./hooks/use-launch";
import { useResizable } from "./hooks/use-resizable";
import { useSelection } from "./hooks/use-selection";
import { useSettings } from "./hooks/use-settings";
import { useSettingsDialog } from "./hooks/use-settings-dialog";
import { useSource } from "./hooks/use-source";
import { buildIndex, EntryIndexContext } from "./lib/entry-index";

export default function App() {
	const selection = useSelection();
	const { settings, setConversion } = useSettings();
	const dialog = useSettingsDialog();
	const filterState = useFilterState();
	const { reset: resetSelection } = selection;
	const { reset: resetFilter } = filterState;
	const onOpened = useCallback(() => {
		resetSelection();
		resetFilter();
	}, [resetSelection, resetFilter]);
	const source = useSource(onOpened);
	const filter = useEntryFilter(source.entries, filterState);
	const pane = useResizable("obbtracter:pane-width", 320, 220, 640);
	const index = useMemo(() => buildIndex(source.entries), [source.entries]);
	useDropOpen(source.openPath);
	useLaunch(source.openPath, selection.selectFile);

	return (
		<EntryIndexContext.Provider value={index}>
			<div className="flex h-full flex-col bg-neutral-950 text-sm">
				<Toolbar
					summary={source.summary}
					entries={filter.filtered}
					filterActive={filter.active}
					selected={selection.selected}
					checked={selection.checked}
					options={settings.conversions}
					onOpenSettings={() => dialog.show("settings")}
					loading={source.loading}
					error={source.error}
					onOpenFile={source.openFile}
					onOpenFolder={source.openFolder}
				/>
				{source.summary ? (
					<div className="flex min-h-0 flex-1">
						<aside
							className="shrink-0 bg-neutral-900/50"
							style={{ width: pane.width }}
						>
							<Sidebar
								key={source.summary.path}
								filter={filter}
								selected={selection.selected}
								checked={selection.checked}
								anchor={selection.anchor}
								onSelectFile={selection.selectFile}
								onSelectRange={selection.selectRange}
								onSelectFolder={selection.selectFolder}
							/>
						</aside>
						<div
							{...pane.handlers}
							className="w-1 shrink-0 cursor-col-resize bg-neutral-800 hover:bg-sky-700"
						/>
						<main className="flex min-w-0 flex-1 flex-col">
							<div className="flex min-h-0 flex-1 flex-col">
								<Preview
									selected={selection.selected}
									onSelectFile={(path) => selection.selectFile(path, false)}
								/>
							</div>
							<DetailPanel
								selected={selection.selected}
								checkedCount={selection.checked.size}
							/>
						</main>
					</div>
				) : (
					<EmptyState
						onOpenFile={source.openFile}
						onOpenFolder={source.openFolder}
					/>
				)}
				<SettingsDialog
					tab={dialog.tab}
					onTab={dialog.show}
					onClose={dialog.close}
					settings={settings}
					onConversion={setConversion}
				/>
			</div>
		</EntryIndexContext.Provider>
	);
}
