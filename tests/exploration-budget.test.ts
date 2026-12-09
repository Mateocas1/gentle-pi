import assert from "node:assert/strict";
import test from "node:test";
import { inferOddPhase } from "../lib/odd-phase-inference.ts";

test("ODD phase inference distinguishes discovery from checks without counting results", () => {
	assert.equal(inferOddPhase("read", { path: "src/main.ts" }), "exploring");
	assert.equal(inferOddPhase("mcp__codegraph__codegraph_query", { query: "main" }), "exploring");
	assert.equal(inferOddPhase("bash", { command: "git status --short" }), "exploring");
	assert.equal(inferOddPhase("bash", { command: "pnpm test" }), "checking");
});
