import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester, type ValidTestCase } from "tsl/ruleTester";
import { messages, unusedExport } from "./unusedExport.ts";

const usedByFile2 = (code: string, file2: string): ValidTestCase<typeof unusedExport> => ({
  files: [
    { fileName: "file.ts", code },
    { fileName: "file2.ts", code: file2 },
  ],
});

test("unusedExport", () => {
  const hasError = ruleTester({
    ruleFn: unusedExport,
    valid: [
      ...[
        "export const foo = 1;",
        "export const foo = () => 1;",
        "const foo = 1; export { foo };",
        "export function foo() { return 1; }",
        "export class foo { }",
        "export type foo = string;",
        "type foo = string; export type { foo };",
        "export const { foo } = { foo: 1 };",
        "export const [foo] = [1];",
      ].map((code) => usedByFile2(code, 'import { foo } from "./file.ts";')),
      ...[
        "const foo = 1; export default foo;",
        "export default function foo() { return 1; }",
        "export default class foo { }",
      ].map((code) => usedByFile2(code, 'import bar from "./file.ts";')),
      usedByFile2("export const foo = 1;", 'import { foo as bar } from "./file.ts";'),
      usedByFile2("export default 1;", 'import { default as bar } from "./file.ts";'),
      usedByFile2(
        "export const foo = 1; export const bar = 2;",
        'import * as utils from "./file.ts";',
      ),
      usedByFile2(
        "export const foo = 1; export default 2;",
        'const load = () => import("./file.ts");',
      ),
      usedByFile2("export type foo = string;", 'type Bar = import("./file.ts").foo;'),
      usedByFile2("export const foo = 1;", 'type Bar = typeof import("./file.ts");'),
      usedByFile2("export type foo = string;", 'export type { foo } from "./file.ts";'),
      usedByFile2("export const bar = 1;", 'export { bar as foo } from "./file.ts";'),
      usedByFile2("export default 1;", 'export { default as foo } from "./file.ts";'),
      usedByFile2("export const foo = 1; export default 2;", 'export * from "./file.ts";'),
    ],
    invalid: [
      {
        files: [
          { fileName: "file.ts", code: "export type foo = string;\nexport type bar = string;" },
          { fileName: "file2.ts", code: 'export type { foo } from "./file.ts";' },
        ],
        errors: [{ fileName: "file.ts", message: messages.unusedNamedExport, line: 2 }],
      },
      {
        files: [
          { fileName: "file.ts", code: "export const foo = 1;\nexport const bar = 2;" },
          { fileName: "file2.ts", code: 'import { foo } from "./file.ts";' },
        ],
        errors: [{ fileName: "file.ts", message: messages.unusedNamedExport, line: 2 }],
      },
      {
        files: [
          {
            fileName: "file.ts",
            code: "export const foo = 1;\nconst bar = 2; export default bar;",
          },
          { fileName: "file2.ts", code: 'import { foo } from "./file.ts";' },
        ],
        errors: [{ fileName: "file.ts", message: messages.unusedDefaultExport, line: 2 }],
      },
      {
        files: [
          { fileName: "file.ts", code: "export const foo = 1;\nconst bar = 2; export { bar };" },
          { fileName: "file2.ts", code: 'import { foo } from "./file.ts";' },
        ],
        errors: [{ fileName: "file.ts", message: messages.unusedNamedExport, line: 2 }],
      },
      {
        files: [
          {
            fileName: "file.ts",
            code: "export const foo = 1;\nexport function bar() { return 2; };",
          },
          { fileName: "file2.ts", code: 'import { foo } from "./file.ts";' },
        ],
        errors: [{ fileName: "file.ts", message: messages.unusedNamedExport, line: 2 }],
      },
      {
        files: [
          { fileName: "file.ts", code: "export const foo = 1;\nexport type Bar = string;" },
          { fileName: "file2.ts", code: 'import { foo as bar } from "./file.ts";' },
        ],
        errors: [{ fileName: "file.ts", message: messages.unusedNamedExport, line: 2 }],
      },
      {
        files: [
          { fileName: "file.ts", code: "export const foo = 1;" },
          {
            fileName: "file2.ts",
            code: 'import { foo } from "./file.ts";\nexport const { a, b: [c] } = { a: foo, b: [2] };',
          },
        ],
        errors: [
          { fileName: "file2.ts", message: messages.unusedNamedExport, line: 2 },
          { fileName: "file2.ts", message: messages.unusedNamedExport, line: 2 },
        ],
      },
    ],
  });
  equal(hasError, false);
});
