#!/usr/bin/env node
import { execFileSync } from "node:child_process"
import type { ExecFileSyncOptionsWithBufferEncoding } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

function run(
	command: string,
	args: string[],
	options: ExecFileSyncOptionsWithBufferEncoding = {},
) {
	process.stdout.write(`$ ${command} ${args.join(" ")}\n`)
	execFileSync(command, args, {
		stdio: "inherit",
		...options,
	})
}

function writeFile(filePath: string, content: string) {
	mkdirSync(path.dirname(filePath), { recursive: true })
	writeFileSync(filePath, content)
}

function writeJson(filePath: string, value: unknown) {
	writeFile(filePath, `${JSON.stringify(value, null, "\t")}\n`)
}

const tempRoot = mkdtempSync(path.join(tmpdir(), "lint-smoke-"))
const fixtureRoot = path.join(tempRoot, "workspace")
const npmCachePath = path.join(tempRoot, ".npm-cache")

try {
	run("npm", ["pack", "--pack-destination", tempRoot], {
		cwd: repoRoot,
		env: {
			...process.env,
			npm_config_cache: npmCachePath,
		},
	})
	const tarballName = readdirSync(tempRoot).find(file => file.endsWith(".tgz"))

	if (!tarballName) {
		throw new Error("Unable to find packed tarball.")
	}

	const tarballPath = path.join(tempRoot, tarballName)

	writeJson(path.join(fixtureRoot, "package.json"), {
		name: "lint-smoke-workspace",
		private: true,
		type: "module",
		packageManager: "npm@12.2.3",
		workspaces: ["packages/*"],
		scripts: {
			"lint": "npm run lint:root && npm run lint:workspaces",
			"lint:root": "eslint . --ignore-pattern \"packages/**\"",
			"lint:workspaces": "npm run lint --workspaces --if-present",
			"lint:scss": "stylelint \"**/*.scss\"",
			"lint:proto": "buf lint && proto-style",
			"knip": "knip",
			"sherif": "sherif",
		},
		devDependencies: {
			"@chris-shaw-2011/lint": `file:${tarballPath}`,
			"typescript": "^7.0.2",
		},
	})

	writeJson(path.join(fixtureRoot, "tsconfig.json"), {
		compilerOptions: {
			target: "ES2022",
			module: "ESNext",
			moduleResolution: "Bundler",
			rootDirs: [".", ".generated"],
			strict: true,
			noEmit: true,
		},
		include: [".generated/**/*.d.ts", "src/**/*.ts", "eslint.config.ts"],
	})

	writeFile(
		path.join(fixtureRoot, "knip.config.ts"),
		`import {\n\tcreateKnipConfig,\n\trootWorkspaceConfig,\n\tworkspaceConfig,\n\ttype SharedKnipConfig,\n} from "@chris-shaw-2011/lint/knip"\n\nconst config: SharedKnipConfig = createKnipConfig({\n\tworkspaces: {\n\t\t".": rootWorkspaceConfig({\n\t\t\tentry: ["src/index.ts"],\n\t\t}),\n\t\t"packages/ts-lib": workspaceConfig({\n\t\t\tentry: ["src/index.ts"],\n\t\t}),\n\t\t"packages/react-app": workspaceConfig({\n\t\t\tentry: ["src/App.tsx"],\n\t\t}),\n\t},\n})\n\nexport default config\n`,
	)

	writeFile(
		path.join(fixtureRoot, "eslint.config.ts"),
		`import config from "@chris-shaw-2011/lint"\n\nexport default [\n\t...config,\n\t{\n\t\tfiles: ["src/**/*.ts"],\n\t},\n]\n`,
	)

	writeFile(
		path.join(fixtureRoot, "src/index.ts"),
		`import styles from "./smoke.module.scss"\n\nconst message = "lint smoke"\n\nexport function toTitle(value: string): string {\n\treturn \`\${styles.example}: \${message}: \${value}\`\n}\n`,
	)
	writeFile(
		path.join(fixtureRoot, "src/smoke.module.scss"),
		`.example {\n\tcolor: #fff;\n}\n`,
	)
	writeFile(
		path.join(fixtureRoot, ".generated/src/smoke.module.scss.d.ts"),
		`declare const styles: {\n\texample: string,\n}\n\nexport default styles\n`,
	)
	writeFile(
		path.join(fixtureRoot, "src/styles.scss"),
		`$brand-color: #fff;\n\n.example {\n\tcolor: $brand-color;\n\tcontent: "lint smoke";\n}\n`,
	)

	writeFile(
		path.join(fixtureRoot, "buf.yaml"),
		`version: v2\nmodules:\n  - path: proto\npolicies:\n  - policy: node_modules/@chris-shaw-2011/lint/buf.policy.yaml\n`,
	)
	writeFile(
		path.join(fixtureRoot, "proto/smoke/v1/smoke.proto"),
		`syntax = "proto3";\n\npackage smoke.v1;\n\nmessage Smoke {\n\tstring message = 1;\n}\n`,
	)

	writeJson(path.join(fixtureRoot, "packages/ts-lib/package.json"), {
		name: "@smoke/ts-lib",
		private: true,
		type: "module",
		scripts: {
			"lint": "eslint .",
			"lint:fix": "eslint . --fix",
		},
	})

	writeJson(path.join(fixtureRoot, "packages/ts-lib/tsconfig.json"), {
		compilerOptions: {
			target: "ES2022",
			module: "NodeNext",
			moduleResolution: "NodeNext",
			strict: true,
			noEmit: true,
		},
		include: ["src/**/*.ts", "eslint.config.ts"],
	})

	writeFile(
		path.join(fixtureRoot, "packages/ts-lib/eslint.config.ts"),
		`import config from "@chris-shaw-2011/lint"\n\nexport default [\n\t...config,\n\t{\n\t\tfiles: ["src/**/*.ts"],\n\t},\n]\n`,
	)

	writeFile(
		path.join(fixtureRoot, "packages/ts-lib/src/index.ts"),
		`export function add(left: number, right: number): number {\n\treturn left + right\n}\n`,
	)

	writeJson(path.join(fixtureRoot, "packages/react-app/package.json"), {
		name: "@smoke/react-app",
		private: true,
		type: "module",
		scripts: {
			"lint": "eslint .",
			"lint:fix": "eslint . --fix",
		},
		dependencies: {
			react: "19.2.4",
		},
	})

	writeJson(path.join(fixtureRoot, "packages/react-app/tsconfig.json"), {
		compilerOptions: {
			target: "ES2022",
			module: "NodeNext",
			moduleResolution: "NodeNext",
			strict: true,
			jsx: "react-jsx",
			noEmit: true,
		},
		include: ["src/**/*.ts", "src/**/*.tsx", "eslint.config.ts"],
	})

	writeFile(
		path.join(fixtureRoot, "packages/react-app/eslint.config.ts"),
		`import config from "@chris-shaw-2011/lint/react"\n\nexport default [\n\t...config,\n\t{\n\t\tfiles: ["src/**/*.{ts,tsx}"],\n\t},\n]\n`,
	)

	writeFile(
		path.join(fixtureRoot, "packages/react-app/src/App.tsx"),
		`import type { JSX } from "react"\n\ninterface AppProps {\n\tlabel: string,\n}\n\nexport function App({ label }: AppProps): JSX.Element {\n\treturn <div>{label}</div>\n}\n`,
	)

	const npmEnv = {
		...process.env,
		npm_config_cache: npmCachePath,
	}

	run("npm", ["install"], { cwd: fixtureRoot, env: npmEnv })
	run("npm", ["audit", "--audit-level=moderate"], { cwd: fixtureRoot, env: npmEnv })
	run("node", ["--input-type=module", "-e", `
		import { createRequire } from "node:module";
		const projectRequire = createRequire(import.meta.url);
		const lintRequire = createRequire(projectRequire.resolve("@chris-shaw-2011/lint"));
		const eslintPath = lintRequire.resolve("eslint");
		const eslintRequire = createRequire(eslintPath);
		for (const file of [eslintPath, eslintRequire.resolve("jiti")]) {
			if (!file.includes("@chris-shaw-2011/lint/node_modules/")) {
				throw new Error("ESLint and its TypeScript config loader must be bundled together: " + file);
			}
		}
	`], { cwd: fixtureRoot })
	run(
		"node",
		[
			"--input-type=module",
			"-e",
			`import { createRequire } from "node:module"; const projectRequire = createRequire(import.meta.url); const lintRequire = createRequire(projectRequire.resolve("@chris-shaw-2011/lint")); if (!projectRequire("typescript").version.startsWith("7.")) { throw new Error("Smoke fixture did not install TypeScript 7.") } if (lintRequire("typescript").version !== "6.0.3") { throw new Error("Lint package did not resolve its bundled TypeScript 6 runtime.") } if (!lintRequire.resolve("ts-api-utils").includes("@chris-shaw-2011/lint/node_modules")) { throw new Error("Lint package did not resolve its bundled ts-api-utils runtime.") } if (!lintRequire.resolve("@eslint-react/eslint-plugin/package.json").includes("@chris-shaw-2011/lint/node_modules")) { throw new Error("Lint package did not resolve its bundled ESLint React runtime.") }`,
		],
		{ cwd: fixtureRoot },
	)
	const eslintBinPath = path.join(fixtureRoot, "node_modules/.bin/eslint")
	const eslintBinMode = statSync(eslintBinPath).mode & 0o111

	if (eslintBinMode === 0) {
		throw new Error(`Installed eslint shim is not executable: ${eslintBinPath}`)
	}

	const bufBinPath = path.join(fixtureRoot, "node_modules/.bin/buf")
	const bufBinMode = statSync(bufBinPath).mode & 0o111

	if (bufBinMode === 0) {
		throw new Error(`Installed buf shim is not executable: ${bufBinPath}`)
	}

	const protoStyleBinPath = path.join(fixtureRoot, "node_modules/.bin/proto-style")
	const protoStyleBinMode = statSync(protoStyleBinPath).mode & 0o111

	if (protoStyleBinMode === 0) {
		throw new Error(`Installed proto-style shim is not executable: ${protoStyleBinPath}`)
	}

	run("npm", ["run", "lint:proto"], { cwd: fixtureRoot, env: npmEnv })
	run("npm", ["run", "lint:root"], { cwd: fixtureRoot, env: npmEnv })
	run("npm", ["run", "lint:scss"], { cwd: fixtureRoot, env: npmEnv })
	const scssModulesUnusedBinPath = path.join(fixtureRoot, "node_modules/.bin/scss-modules-unused")

	if ((statSync(scssModulesUnusedBinPath).mode & 0o111) === 0) {
		throw new Error(`Installed scss-modules-unused shim is not executable: ${scssModulesUnusedBinPath}`)
	}

	run("npm", ["exec", "--", "scss-modules-unused", "--project", "tsconfig.json"], {
		cwd: fixtureRoot,
		env: npmEnv,
	})
	run("npm", ["run", "lint:workspaces"], { cwd: fixtureRoot, env: npmEnv })
	run("npm", ["run", "lint", "-w", "@smoke/ts-lib"], { cwd: fixtureRoot, env: npmEnv })
	run("npm", ["run", "knip", "--", "--config", "knip.config.ts", "--reporter", "compact"], {
		cwd: fixtureRoot,
		env: npmEnv,
	})
	run("npm", ["run", "sherif", "--", "."], { cwd: fixtureRoot, env: npmEnv })
	run(
		"node",
		[
			"--input-type=module",
			"-e",
			"const normal = (await import('@chris-shaw-2011/lint')).default; const withoutTypeInference = (await import('@chris-shaw-2011/lint/without-type-inference')).default; if (normal.length !== withoutTypeInference.length + 1) { throw new Error('Unexpected shared config entry point composition') } if (!normal.at(-1)?.plugins?.['type-inference'] || normal.at(-1)?.rules?.['type-inference/no-inferrable-return-type'] !== 'error') { throw new Error('Missing normal type-inference integration') } if (withoutTypeInference.some(config => Object.keys(config.plugins ?? {}).includes('type-inference') || Object.keys(config.rules ?? {}).some(rule => rule.startsWith('type-inference/')))) { throw new Error('without-type-inference leaked the type-inference integration') }",
		],
		{ cwd: fixtureRoot },
	)
	run(
		"node",
		[
			"--input-type=module",
			"-e",
			"import { createKnipConfig, rootWorkspaceConfig, workspaceConfig } from '@chris-shaw-2011/lint/knip'; const config = createKnipConfig({ workspaces: { '.': rootWorkspaceConfig(), 'packages/*': workspaceConfig() } }); if (!Array.isArray(config.entry) || !config.entry.includes('**/eslint.config.{js,mjs,cjs,ts,mts,cts}') || !config.entry.includes('**/knip.config.{js,mjs,cjs,ts,mts,cts}')) { throw new Error('Missing shared knip entry patterns') }",
		],
		{ cwd: fixtureRoot },
	)

	process.stdout.write("Smoke test passed.\n")
}
finally {
	rmSync(tempRoot, { recursive: true, force: true })
}
