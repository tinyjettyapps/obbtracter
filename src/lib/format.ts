const UNITS = ["B", "KB", "MB", "GB", "TB"];

export const formatSize = (bytes: number) => {
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < UNITS.length - 1) {
		value /= 1024;
		unit += 1;
	}
	return `${unit === 0 ? value : value.toFixed(1)} ${UNITS[unit]}`;
};

export const formatNumber = (value: number) => value.toLocaleString("en-US");

export const formatError = (error: unknown) => {
	switch (typeof error) {
		case "string":
			return error;
		case "object":
			return error instanceof Error ? error.message : JSON.stringify(error);
		default:
			return String(error);
	}
};

export const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);

export const dirname = (path: string) => {
	const cut = path.lastIndexOf("/");
	return cut < 0 ? "" : path.slice(0, cut);
};

export const toHex = (bytes: Uint8Array) =>
	Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(" ");

const printable = (byte: number) =>
	byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : ".";

export const formatDump = (bytes: Uint8Array) => {
	const lines: string[] = [];
	for (let offset = 0; offset < bytes.length; offset += 16) {
		const chunk = bytes.subarray(offset, offset + 16);
		const hex = Array.from(chunk, (byte) => byte.toString(16).padStart(2, "0"));
		const column = `${hex.slice(0, 8).join(" ")}  ${hex.slice(8).join(" ")}`;
		const ascii = Array.from(chunk, printable).join("");
		lines.push(
			`${offset.toString(16).padStart(8, "0")} | ${column.padEnd(49)}| ${ascii}`,
		);
	}
	return lines.join("\n");
};
