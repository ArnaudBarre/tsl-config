import { defineRule } from "tsl";
import { ruleTester } from "tsl/ruleTester";
import { SyntaxKind, TypeFlags } from "typescript";

// Extension of no-unnecessary-condition (https://github.com/typescript-eslint/typescript-eslint/issues/8079)
// The case where the left side is never nullish is reported by no-unnecessary-condition
const messages = {
  uselessNullCoalescing:
    "Unnecessary coalescing, undefined is not included in the left-hand side of the `??` operator.",
  uselessUndefinedCoalescing:
    "Unnecessary coalescing, null is not included in the left-hand side of the `??` operator.",
  removeNullishCoalescing: "Remove unnecessary nullish coalescing.",
};

// Coalescing is always necessary if `any`, `unknown` or a naked type parameter is involved
const ignoredFlags = [
  TypeFlags.Any,
  TypeFlags.Unknown,
  TypeFlags.TypeParameter,
  TypeFlags.TypeVariable,
  TypeFlags.Never,
];

export const noUselessNullishCoalescing = defineRule(() => ({
  name: "arnaudBarre/noUselessNullishCoalescing",
  visitor: {
    BinaryExpression(context, node) {
      if (
        node.operatorToken.kind !== SyntaxKind.QuestionQuestionToken
        && node.operatorToken.kind !== SyntaxKind.QuestionQuestionEqualsToken
      ) {
        return;
      }
      const isNull = node.right.kind === SyntaxKind.NullKeyword;
      const isUndefined =
        node.right.kind === SyntaxKind.Identifier && node.right.text === "undefined";
      if (!isNull && !isUndefined) return;

      // Without noUncheckedIndexedAccess, `arr[0] ?? null` converts an out-of-bounds undefined to null
      if (
        node.left.kind === SyntaxKind.ElementAccessExpression
        && context.compilerOptions.noUncheckedIndexedAccess !== true
      ) {
        return;
      }

      const leftType = context.utils.getConstrainedTypeAtLocation(node.left);
      const hasFlag = (flag: TypeFlags) => context.utils.typeOrUnionHasFlag(leftType, flag);
      if (ignoredFlags.some(hasFlag)) return;
      const hasNull = hasFlag(TypeFlags.Null);
      const hasUndefined = hasFlag(TypeFlags.Undefined) || hasFlag(TypeFlags.Void);

      const message =
        isNull && hasNull && !hasUndefined
          ? messages.uselessNullCoalescing
          : isUndefined && hasUndefined && !hasNull
            ? messages.uselessUndefinedCoalescing
            : null;
      if (message === null) return;

      context.report({
        start: node.operatorToken.getStart(),
        end: node.right.getEnd(),
        message,
        suggestions: [
          {
            message: messages.removeNullishCoalescing,
            changes: [{ start: node.left.getEnd(), end: node.right.getEnd(), newText: "" }],
          },
        ],
      });
    },
  },
}));

const invalid = (code: string, message: string, output: string) => ({
  code,
  errors: [
    {
      message,
      suggestions: [{ message: messages.removeNullishCoalescing, output }],
    },
  ],
});

export const test = () =>
  ruleTester({
    ruleFn: noUselessNullishCoalescing,
    valid: [
      "declare const a: string | null | undefined; a ?? null;",
      "declare const a: string | null | undefined; a ?? undefined;",
      "declare const a: string | undefined; a ?? null;",
      "declare const a: string | null; a ?? undefined;",
      "declare const a: string | null; a ?? 'default';",
      // Never nullish: reported by no-unnecessary-condition
      "declare const a: string; a ?? null;",
      "declare const a: any; a ?? null;",
      "declare const a: unknown; a ?? undefined;",
      "function f<T>(a: T) { return a ?? null; }",
      "declare const arr: (string | null)[]; arr[0] ?? null;",
      "declare const a: { b?: string | null }; a.b ?? null;",
      "declare const a: { b: string | null } | undefined; a?.b ?? null;",
      {
        code: "declare const arr: (string | null)[]; arr[0] ?? null;",
        compilerOptions: { noUncheckedIndexedAccess: true },
      },
    ],
    invalid: [
      invalid(
        "declare const a: string | null; const b = a ?? null;",
        messages.uselessNullCoalescing,
        "declare const a: string | null; const b = a;",
      ),
      invalid(
        "declare const a: string | undefined; const b = a ?? undefined;",
        messages.uselessUndefinedCoalescing,
        "declare const a: string | undefined; const b = a;",
      ),
      invalid(
        "declare const a: { b?: string }; const c = a.b ?? undefined;",
        messages.uselessUndefinedCoalescing,
        "declare const a: { b?: string }; const c = a.b;",
      ),
      invalid(
        "declare const a: { b: string | null }; const c = a.b ?? null;",
        messages.uselessNullCoalescing,
        "declare const a: { b: string | null }; const c = a.b;",
      ),
      {
        ...invalid(
          "declare const r: Record<string, string>; r['a'] ?? undefined;",
          messages.uselessUndefinedCoalescing,
          "declare const r: Record<string, string>; r['a'];",
        ),
        compilerOptions: { noUncheckedIndexedAccess: true },
      },
      invalid(
        "declare let a: string | null; a ??= null;",
        messages.uselessNullCoalescing,
        "declare let a: string | null; a;",
      ),
    ],
  });
