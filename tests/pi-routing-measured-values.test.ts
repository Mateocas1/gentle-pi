import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { CONTEXT_BACKSTOP_FRACTION, CONTEXT_BACKSTOP_TOKENS } from "../lib/context-backstop.ts";

// harness-continuity T11/S10: the mirrored Pi routing keeps the measured context backstop.
const ROOT = join(import.meta.dirname, "..");
const MIRROR = join(ROOT, "contracts", "review-provider-contract-mirror");
const routing = (): string => {
	const { contract_semver } = JSON.parse(readFileSync(join(MIRROR, "provider-contract.lock.json"), "utf8")) as { contract_semver: string };
	return readFileSync(join(MIRROR, `v${contract_semver}`, "bundle", "routing", "pi.md"), "utf8");
};

test("S10: Pi routing names the measured context backstop values", () => {
	const text = routing();
	assert.equal(CONTEXT_BACKSTOP_TOKENS, 150_000);
	assert.equal(CONTEXT_BACKSTOP_FRACTION, 0.15);
	assert.ok(text.includes("at the lower of approximately 150k parent-context tokens or 15% of the context window"));
});
