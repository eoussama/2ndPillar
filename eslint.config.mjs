import dx from "@eoussama/dx";
import nx from "@nx/eslint-plugin";



/**
 * @description
 * Which projects can depend on which.
 */
const BOUNDARIES = [
  { sourceTag: "type:lib", onlyDependOnLibsWithTags: ["type:lib"] },
  { sourceTag: "type:testing", onlyDependOnLibsWithTags: ["type:lib"] },
  { sourceTag: "*", onlyDependOnLibsWithTags: ["*"] },
];

export default dx({
  ignores: ["**/__fixtures__/**"],
}, {
  name: "2ndpillar/module-boundaries",
  files: ["**/*.{ts,tsx}"],
  plugins: { "@nx": nx },
  rules: {
    "@nx/enforce-module-boundaries": ["error", {
      depConstraints: [...BOUNDARIES, { sourceTag: "*", notDependOnLibsWithTags: ["type:testing"] }],
    }],
  },
}, {
  name: "2ndpillar/module-boundaries-of-tests",
  files: ["**/*.spec.{ts,tsx}", "**/testing/**/*.ts", "apps/*-e2e/**/*.ts"],
  rules: {
    "@nx/enforce-module-boundaries": ["error", { depConstraints: BOUNDARIES }],
  },
}, {
  name: "2ndpillar/api",
  files: ["apps/api/**/*.ts"],
  rules: {
    // NestJS injects classes and validates DTOs from the types of their members at
    // runtime, which `import type` erases.
    "ts/consistent-type-imports": "off",

    // The constructors only declare the services to inject.
    "jsdoc/require-jsdoc": ["warn", {
      publicOnly: true,
      checkConstructors: false,
      require: {
        ArrowFunctionExpression: true,
        ClassDeclaration: true,
        FunctionDeclaration: true,
        MethodDefinition: true,
      },
    }],
  },
}, {
  name: "2ndpillar/described-by-decorators",
  files: ["apps/api/**/*.{controller,module,dto}.ts"],
  rules: {
    // Their decorators already describe them, in the OpenAPI document as well.
    "jsdoc/require-jsdoc": "off",
  },
}, {
  name: "2ndpillar/tests",
  files: ["**/*.spec.{ts,tsx}", "**/jest.config.ts"],
  rules: {
    "jsdoc/require-jsdoc": "off",
  },
}, {
  name: "2ndpillar/commonjs",
  files: ["**/jest.config.ts", "**/webpack.config.js", "jest.preset.js"],
  rules: {
    "ts/no-require-imports": "off",
  },
});
