import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { createGentleAiExtension } from "../extensions/gentle-ai.ts";

type Handler = (event: any, ctx: ExtensionContext) => any;
function fixture(t: TestContext, extraEnv: Record<string, string> = {}) {
	const cwd = mkdtempSync(join(tmpdir(), "exploration-budget-"));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	const handlers = new Map<string, Handler>();
	const messages: any[] = [];
	const results: any[] = [];
	const pi = {
		on(name: string, handler: Handler) { handlers.set(name, handler); },
		events: { on() {}, emit() {} }, registerCommand() {}, registerTool() {},
		getActiveTools: () => ["read", "grep", "find", "ls"], getFlag: () => undefined,
		sendMessage(message: any, options: any) { messages.push({ message, options }); },
	} as unknown as ExtensionAPI;
	createGentleAiExtension({
		nativeReviewCli: null,
		contextBackstopMeasure: { minIntervalMs: 0 },
		processEnv: { GENTLE_PI_CONFIG_HOME: join(cwd, "config"), GENTLE_PI_AGENTS_CHILD: "0", ...extraEnv },
		resolveTelemetryTriggerBinary: () => "/usr/bin/true", telemetryTriggerSpawn: (() => undefined) as never,
	})(pi);
	const ctx = { cwd, hasUI: false, mode: "interactive", ui: { notify() {} },
		sessionManager: { getSessionId: () => "exploration-test", getCwd: () => cwd },
		getContextUsage: () => undefined, isIdle: () => false,
	} as unknown as ExtensionContext;
	const start = () => handlers.get("before_agent_start")!({ messageType: "user", prompt: "test", systemPrompt: "primary" }, ctx);
	const call = (id: string, name = "read", extra: Record<string, unknown> = {}) => handlers.get("tool_call")!({ toolCallId: id, toolName: name, input: { path: join(cwd, "example") }, ...extra }, ctx);
	const result = (id: string, name = "read", extra: Record<string, unknown> = {}) => {
		const event = { toolCallId: id, toolName: name, input: { path: join(cwd, "example") }, isError: false,
			content: [{ type: "text", text: "original" }], details: { native: true }, structuredContent: { opaque: true }, ...extra };
		const original = structuredClone(event);
		results.push({ event, original });
		return handlers.get("tool_result")!(event, ctx);
	};
	return { ctx, messages, results, start, call, result };
}

test("crossing the former exploration lookup and byte thresholds does not inject a message", async (t) => {
	const f = fixture(t);
	await f.start();
	for (let index = 0; index < 4; index++) {
		const id = String(index);
		await f.call(id);
		const extra = index === 3 ? { content: [{ type: "text", text: "x".repeat(40_001) }] } : {};
		assert.equal(await f.result(id, "read", extra), undefined);
	}
	assert.deepEqual(f.messages, []);
	for (const { event, original } of f.results) assert.deepEqual(event, original);
});

test("the measured context backstop still appends its notice to the tool result", async (t) => {
	for (const mode of ["organic", "full-delegation"]) {
		const f = fixture(t, { GENTLE_PI_ORCHESTRATOR_MODE: mode });
		await f.start();
		(f.ctx as any).getContextUsage = () => ({ tokens: 160_000, contextWindow: 1_000_000 });
		await f.call("read");
		const patch = await f.result("read");
		assert.deepEqual(patch.content[0], { type: "text", text: "original" });
		assert.equal(patch.content.length, 2);
		assert.match(patch.content[1].text, /Context backstop:/);
		assert.match(patch.content[1].text, mode === "organic" ? /state checks stay inline/ : /keep only state checks in this context/);
		assert.deepEqual(patch.structuredContent, { opaque: true });
		assert.equal("details" in patch, false);
		assert.equal("isError" in patch, false);
		assert.deepEqual(f.results[0].event, f.results[0].original);
		assert.deepEqual(f.messages, []);
	}
});
