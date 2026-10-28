import { useCallback } from "react";
import { decodeEntry, readHead, readText } from "../lib/api";
import { useAsync } from "./use-async";

export const useText = (path: string) =>
	useAsync(useCallback(() => readText(path), [path]));

export const useHead = (path: string, length: number) =>
	useAsync(useCallback(() => readHead(path, length), [path, length]));

export const useDecoded = <T>(path: string) =>
	useAsync(useCallback(() => decodeEntry<T>(path), [path]));
