import { readFileSync } from "node:fs";

/**
 * Package version, read from package.json so it cannot drift from the release.
 * Both `src/` and the bundled `dist/` sit one level below package.json.
 */
function readVersion(): string {
	try {
		const raw = readFileSync(new URL("../package.json", import.meta.url), "utf-8");
		const { version } = JSON.parse(raw) as { version?: unknown };
		return typeof version === "string" ? version : "unknown";
	} catch {
		return "unknown";
	}
}

export const VERSION = readVersion();
