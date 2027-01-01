import type { GuardConfig } from "./schema.js";

const LOOPBACK_HOST = /^(localhost|127(\.\d{1,3}){3}|::1|\[::1\])$/i;

/**
 * Lists settings that load fine but do not protect the way they look like they
 * do. The config still works as before; the caller decides how to show these.
 *
 * @param raw The parsed YAML, before validation removed unknown keys.
 */
export function findConfigWarnings(raw: unknown, config: GuardConfig): string[] {
	const warnings: string[] = [];

	for (const path of findDroppedKeys(raw, config)) {
		const isRuleKey = /^policy\.rules\.\d+\./.test(path);
		warnings.push(
			`Unknown config key "${path}" is ignored${
				isRuleKey ? '. A rule without a valid "allow" key allows the tool' : ""
			}`,
		);
	}

	config.policy.rules.forEach((rule, index) => {
		if (rule.readOnly && rule.allow) {
			warnings.push(
				`policy.rules.${index} (${rule.tool}): "readOnly" is not enforced, so every matching tool is allowed, including ones that write. List the read tools by name instead`,
			);
		}
	});

	if (config.listen.transport === "http" && !LOOPBACK_HOST.test(config.listen.host)) {
		warnings.push(
			`HTTP transport listens on "${config.listen.host}" without client authentication: anyone who can reach port ${config.listen.port} can call the allowed tools. Set listen.host to 127.0.0.1 or restrict access to the port`,
		);
	}

	return warnings;
}

/** Paths present in the input but missing from the validated output. */
function findDroppedKeys(raw: unknown, parsed: unknown, path = ""): string[] {
	if (raw === null || typeof raw !== "object" || parsed === null || typeof parsed !== "object") {
		return [];
	}
	const output = parsed as Record<string, unknown>;
	return Object.entries(raw).flatMap(([key, value]) => {
		const keyPath = path ? `${path}.${key}` : key;
		return Object.hasOwn(output, key) ? findDroppedKeys(value, output[key], keyPath) : [keyPath];
	});
}
