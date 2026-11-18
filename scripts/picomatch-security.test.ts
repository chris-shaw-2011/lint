import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import test from "node:test"

void test("bundled glob matcher handles repeated extglobs without blocking", () => {
	const require = createRequire(import.meta.url)
	const toolRequire = createRequire(require.resolve("@stylistic/eslint-plugin"))
	const matcherPath = toolRequire.resolve("picomatch")
	const source = `
		const assert = require("node:assert/strict");
		const match = require(${JSON.stringify(matcherPath)});
		for (const pattern of ["+(*)b", "+(*a)b"]) {
			assert.equal(match(pattern)("a".repeat(100) + "c"), false);
			assert.equal(match(pattern)("aaab"), true);
		}
		assert.equal(match("**/*.tsx")("src/components/Button.tsx"), true);
		assert.equal(match("**/*.tsx")("src/components/Button.ts"), false);
	`

	assert.doesNotThrow(() => execFileSync(process.execPath, ["-e", source], {
		timeout: 5000,
	}))
})
