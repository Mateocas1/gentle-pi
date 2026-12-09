import assert from "node:assert/strict";
import test from "node:test";
import { rejectUndocumentedWriterLaunch, rejectUnscopedBoundedWriterDispatch } from "../lib/bounded-writer-admission.ts";

const launch = { agent: "worker", task: "Implement the source change.", allowed_edit_surfaces: ["src/**/*.ts"] };

test("an array-only launch passes the writer scope guard", () => {
	assert.equal(rejectUnscopedBoundedWriterDispatch(launch), undefined);
});

test("same-message writer admission compares array and Markdown scopes", () => {
	const markdown = { agent: "gentle-ai-worker", task: "## Allowed edit surfaces\nlib/app.ts" };
	const admit = (other: typeof markdown) => rejectUndocumentedWriterLaunch(launch, {
		root: process.cwd(),
		contextUsage: undefined,
		sameMessageCalls: [launch, other].map(args => ({ name: "subagent_run", arguments: args })),
	});
	assert.equal(admit(markdown), undefined);
	assert.equal(admit({ ...markdown, task: "## Allowed edit surfaces\nsrc/model.ts" })?.block, true);
});
