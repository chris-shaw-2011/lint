import { createKnipConfig } from "./src/knip.ts"

export default createKnipConfig({
	typescript: {
		config: "tsconfig.build.json",
	},
	entry: [
		"src/react.ts",
		"src/knip.ts",
		"src/bin/buf.ts",
		"src/bin/eslint.ts",
		"src/bin/knip.ts",
		"src/bin/proto-style.ts",
		"src/bin/scss-modules-unused.ts",
		"src/bin/sherif.ts",
		"src/bin/stylelint.ts",
		"src/stylelint.ts",
	],
	project: [
		"src/**/*.ts",
		"scripts/**/*.ts",
	],
	ignoreDependencies: [
		"@bufbuild/buf",
		"@stylistic/stylelint-config",
		"jiti", // ESLint loads TypeScript configs through this optional peer.
		"jsonc-eslint-parser",
		"sherif",
		"stylelint-config-standard-scss",
		"stylelint-scss",
		"ts-api-utils",
	],
})
