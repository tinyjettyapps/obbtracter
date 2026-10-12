import type { EntryMeta } from "./api-types";

export type FileNode = {
	type: "file";
	path: string;
	name: string;
	entry: EntryMeta;
};

export type FolderNode = {
	type: "folder";
	path: string;
	name: string;
	count: number;
	size: number;
	children: TreeNode[];
};

export type TreeNode = FileNode | FolderNode;

export type TreeRow =
	| {
			type: "folder";
			path: string;
			name: string;
			depth: number;
			count: number;
			open: boolean;
	  }
	| {
			type: "file";
			path: string;
			name: string;
			depth: number;
			entry: EntryMeta;
			dir?: string;
	  };

const collator = new Intl.Collator(undefined, {
	numeric: true,
	sensitivity: "base",
});

const compareNodes = (a: TreeNode, b: TreeNode) => {
	if (a.type !== b.type) {
		return a.type === "folder" ? -1 : 1;
	}
	return collator.compare(a.name, b.name);
};

const finalize = (folder: FolderNode) => {
	folder.children.sort(compareNodes);
	for (const child of folder.children) {
		switch (child.type) {
			case "folder":
				finalize(child);
				folder.count += child.count;
				folder.size += child.size;
				break;
			case "file":
				folder.count += 1;
				folder.size += child.entry.size;
				break;
		}
	}
};

export const buildTree = (entries: readonly EntryMeta[]): FolderNode => {
	const root: FolderNode = {
		type: "folder",
		path: "",
		name: "",
		count: 0,
		size: 0,
		children: [],
	};
	const folders = new Map<string, FolderNode>([["", root]]);

	const ensure = (path: string): FolderNode => {
		const found = folders.get(path);
		if (found) {
			return found;
		}
		const cut = path.lastIndexOf("/");
		const parent = ensure(cut < 0 ? "" : path.slice(0, cut));
		const node: FolderNode = {
			type: "folder",
			path,
			name: path.slice(cut + 1),
			count: 0,
			size: 0,
			children: [],
		};
		parent.children.push(node);
		folders.set(path, node);
		return node;
	};

	for (const entry of entries) {
		const cut = entry.path.lastIndexOf("/");
		ensure(cut < 0 ? "" : entry.path.slice(0, cut)).children.push({
			type: "file",
			path: entry.path,
			name: entry.path.slice(cut + 1),
			entry,
		});
	}
	finalize(root);
	return root;
};

export const flattenTree = (
	root: FolderNode,
	expanded: ReadonlySet<string>,
): TreeRow[] => {
	const rows: TreeRow[] = [];
	const walk = (folder: FolderNode, depth: number) => {
		for (const child of folder.children) {
			switch (child.type) {
				case "folder": {
					const open = expanded.has(child.path);
					rows.push({
						type: "folder",
						path: child.path,
						name: child.name,
						depth,
						count: child.count,
						open,
					});
					if (open) {
						walk(child, depth + 1);
					}
					break;
				}
				case "file":
					rows.push({
						type: "file",
						path: child.path,
						name: child.name,
						depth,
						entry: child.entry,
					});
					break;
			}
		}
	};
	walk(root, 0);
	return rows;
};

export const ancestorsOf = (path: string) => {
	const result: string[] = [];
	let cut = path.indexOf("/");
	while (cut >= 0) {
		result.push(path.slice(0, cut));
		cut = path.indexOf("/", cut + 1);
	}
	return result;
};

/** Folders to open on load: descend while a folder's only child is a folder (e.g. `assets/`). */
export const soleFolderChain = (root: FolderNode): string[] => {
	const chain: string[] = [];
	let node = root;
	while (node.children.length === 1 && node.children[0].type === "folder") {
		node = node.children[0];
		chain.push(node.path);
	}
	return chain;
};
