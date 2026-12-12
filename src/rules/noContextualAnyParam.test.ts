import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { message, noContextualAnyParam } from "./noContextualAnyParam.ts";

test("noContextualAnyParam", () => {
  const hasError = ruleTester({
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
  equal(hasError, false);
});
