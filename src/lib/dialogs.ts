import { open } from "@tauri-apps/plugin-dialog";

export const pickArchive = () =>
	open({
		multiple: false,
		directory: false,
		title: "Open OBB or archive",
		filters: [
			{ name: "Archives", extensions: ["obb", "zip", "apk", "7z"] },
			{ name: "All files", extensions: ["*"] },
		],
	});

export const pickDirectory = (title: string) =>
	open({ multiple: false, directory: true, title });
