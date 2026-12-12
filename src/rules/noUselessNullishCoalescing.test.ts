import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { messages, noUselessNullishCoalescing } from "./noUselessNullishCoalescing.ts";

const invalid = (code: string, message: string, output: string) => ({
  code,
  errors: [
    {
      message,
      suggestions: [{ message: messages.removeNullishCoalescing, output }],
    },
  ],
});

test("noUselessNullishCoalescing", () => {
  const hasError = ruleTester({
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
  equal(hasError, false);
});
