import { defineRule } from "tsl";
import { ruleTester } from "tsl/ruleTester";
import { SyntaxKind, TypeFlags } from "typescript";

// Parameters typed `any` by their context (ex: `.map((item) => ...)` on an `any[]`)
// are not reported by noImplicitAny, so `any` silently spreads.
const message =
  "This parameter is `any` from its context. Fix the source type or write `: any` to make it explicit.";

export const noContextualAnyParam = defineRule(() => ({
  name: "arnaudBarre/noContextualAnyParam",
  visitor: {
    Parameter(context, node) {
      if (node.type) return;
      if (
        node.parent.kind !== SyntaxKind.ArrowFunction
        && node.parent.kind !== SyntaxKind.FunctionExpression
      ) {
        return;
      }
      const type = context.checker.getTypeAtLocation(node.name);
      if (type.flags !== TypeFlags.Any) return;
      context.report({ node, message });
    },
  },
}));

export const test = () =>
  ruleTester({
    ruleFn: noContextualAnyParam,
    valid: [
      "declare const a: string[]; a.map((v) => v);",
      "declare const a: any[]; a.map((v: any) => v);",
      "declare const a: any[]; a.map((v: unknown) => v);",
      "declare const a: any[]; a.map(function (v: any) { return v; });",
      "declare const a: unknown[]; a.map((v) => v);",
      "function f<T extends object>(o: T) { return Object.values<unknown>(o as Record<string, unknown>).map((v) => v); }",
      "const f = (cb: (v: string) => void) => cb('a'); f((v) => v);",
    ],
    invalid: [
      { code: "declare const a: any[]; a.map((v) => v);", errors: [{ message }] },
      {
        code: "declare const a: any[]; a.map(function (v) { return v; });",
        errors: [{ message }],
      },
      { code: "declare const a: any[]; a.map(({ b }) => b);", errors: [{ message }] },
      {
        code: "declare const a: any[]; a.forEach((v, i) => v);",
        errors: [{ message }],
      },
      {
        code: "const f = (cb: (v: any) => void) => cb(1); f((v) => v);",
        errors: [{ message }],
      },
      {
        // Object.values on a generic mapped type falls back to the `any[]` overload
        code: "type M<T> = { [K in keyof T]: { a: T[K] } }; function f<T extends Record<string, string>>(o: M<T>) { Object.values(o).map((v) => v.a); }",
        errors: [{ message }],
      },
    ],
  });
