import { dirname, join } from "node:path";
import { type AST, defineRule } from "tsl";
import { ruleTester, type ValidTestCase } from "tsl/ruleTester";
import { SyntaxKind } from "typescript";

// Simplifications: only relative imports with full paths (`./foo.ts`) are tracked,
// re-exported names are counted as used but not checked themselves,
// `require` is not supported, and paths are not normalized for Windows.
const messages = {
  unusedDefaultExport: "This default export is never used. 'export default' can be removed.",
  unusedNamedExport: "This named export is never used. The export keyword can be removed.",
};

type ImportUsage = { named: string[]; default: boolean; star: boolean };
type Data = {
  path: string;
  imports: Record<string, ImportUsage>;
  exports: {
    named: { name: string; node: AST.AnyNode }[];
    default: { start: number; end: number } | undefined;
  };
  usages: ImportUsage[];
};

const hasExportModifier = (node: { modifiers?: readonly { kind: SyntaxKind }[] }) =>
  node.modifiers?.some((m) => m.kind === SyntaxKind.ExportKeyword) ?? false;

const getUsage = (context: { sourceFile: AST.SourceFile; data: Data }, path: string) => {
  if (!path.startsWith(".")) return;
  if (!path.endsWith(".ts") && !path.endsWith(".tsx")) return;
  const fullPath = join(dirname(context.sourceFile.fileName), path);
  return (context.data.imports[fullPath] ??= { named: [], default: false, star: false });
};

const addBindingNames = (data: Data, name: AST.BindingName) => {
  if (name.kind === SyntaxKind.Identifier) {
    data.exports.named.push({ name: name.text, node: name });
    return;
  }
  for (const element of name.elements) {
    if (element.kind === SyntaxKind.OmittedExpression) continue;
    addBindingNames(data, element.name);
  }
};

export const unusedExport = defineRule(() => ({
  name: "arnaudBarre/unusedExport",
  createData: (context): Data => ({
    path: context.sourceFile.fileName,
    imports: {},
    exports: { named: [], default: undefined },
    usages: [],
  }),
  visitor: {
    SourceFile(context) {
      for (const el of context.sourceFile.statements) {
        switch (el.kind) {
          case SyntaxKind.ExportDeclaration:
            if (el.moduleSpecifier?.kind === SyntaxKind.StringLiteral) {
              // `export { a } from "./foo.ts"` counts as a usage of `a`
              const usage = getUsage(context, el.moduleSpecifier.text);
              if (!usage) break;
              if (el.exportClause?.kind === SyntaxKind.NamedExports) {
                for (const e of el.exportClause.elements) {
                  const importedName = (e.propertyName ?? e.name).text;
                  if (importedName === "default") {
                    usage.default = true;
                  } else {
                    usage.named.push(importedName);
                  }
                }
              } else {
                usage.star = true;
              }
              break;
            }
            if (el.exportClause?.kind === SyntaxKind.NamedExports) {
              for (const e of el.exportClause.elements) {
                context.data.exports.named.push({ name: e.name.text, node: e.name });
              }
            }
            break;
          case SyntaxKind.ExportAssignment:
            if (el.isExportEquals) break;
            context.data.exports.default = {
              start: el.getStart(),
              end: el.expression.getStart() - 1,
            };
            break;
          case SyntaxKind.VariableStatement:
            if (hasExportModifier(el)) {
              for (const v of el.declarationList.declarations) {
                addBindingNames(context.data, v.name);
              }
            }
            break;
          case SyntaxKind.TypeAliasDeclaration:
            if (hasExportModifier(el)) {
              context.data.exports.named.push({ name: el.name.text, node: el.name });
            }
            break;
          case SyntaxKind.FunctionDeclaration:
          case SyntaxKind.ClassDeclaration:
            if (hasExportModifier(el)) {
              const defaultModifier = el.modifiers?.find(
                (m) => m.kind === SyntaxKind.DefaultKeyword,
              );
              if (defaultModifier) {
                context.data.exports.default = {
                  start: defaultModifier.getStart(),
                  end: defaultModifier.getEnd(),
                };
              } else if (el.name) {
                context.data.exports.named.push({ name: el.name.text, node: el.name });
              }
            }
            break;
          default:
            break;
        }
      }
    },
    ImportDeclaration(context, node) {
      if (node.moduleSpecifier.kind !== SyntaxKind.StringLiteral) return;
      if (!node.importClause) return;
      const usage = getUsage(context, node.moduleSpecifier.text);
      if (!usage) return;
      if (node.importClause.name) usage.default = true;
      const bindings = node.importClause.namedBindings;
      if (bindings?.kind === SyntaxKind.NamedImports) {
        for (const el of bindings.elements) {
          const importedName = (el.propertyName ?? el.name).text;
          if (importedName === "default") {
            usage.default = true;
          } else {
            usage.named.push(importedName);
          }
        }
      } else if (bindings?.kind === SyntaxKind.NamespaceImport) {
        usage.star = true;
      }
    },
    // import("./foo.ts")
    CallExpression(context, node) {
      if (node.expression.kind !== SyntaxKind.ImportKeyword) return;
      const arg = node.arguments.at(0);
      if (arg?.kind !== SyntaxKind.StringLiteral) return;
      const usage = getUsage(context, arg.text);
      if (usage) usage.star = true;
    },
    // typeof import("./foo.ts") or import("./foo.ts").Foo
    ImportType(context, node) {
      if (node.argument.kind !== SyntaxKind.LiteralType) return;
      if (node.argument.literal.kind !== SyntaxKind.StringLiteral) return;
      const usage = getUsage(context, node.argument.literal.text);
      if (!usage) return;
      if (!node.qualifier) {
        usage.star = true;
        return;
      }
      let first = node.qualifier;
      while (first.kind === SyntaxKind.QualifiedName) first = first.left;
      usage.named.push(first.text);
    },
  },
  aggregate(context, files) {
    const map: Record<string, Data | undefined> = {};
    for (const file of files) map[file.data.path] = file.data;
    for (const file of files) {
      for (const path in file.data.imports) {
        map[path]?.usages.push(file.data.imports[path]);
      }
    }
    for (const file of files) {
      if (
        file.data.exports.default
        && !file.sourceFile.fileName.includes(".config.")
        && !file.data.usages.some((u) => u.default || u.star)
      ) {
        context.report({
          message: messages.unusedDefaultExport,
          sourceFile: file.sourceFile,
          ...file.data.exports.default,
        });
      }
      for (const named of file.data.exports.named) {
        if (!file.data.usages.some((u) => u.star || u.named.includes(named.name))) {
          context.report({
            message: messages.unusedNamedExport,
            sourceFile: file.sourceFile,
            node: named.node,
          });
        }
      }
    }
  },
}));

const usedByFile2 = (code: string, file2: string): ValidTestCase<typeof unusedExport> => ({
  files: [
    { fileName: "file.ts", code },
    { fileName: "file2.ts", code: file2 },
  ],
});

export const test = () =>
  ruleTester({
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
