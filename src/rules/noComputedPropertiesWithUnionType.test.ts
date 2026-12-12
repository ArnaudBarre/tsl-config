import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { message, noComputedPropertiesWithUnionType } from "./noComputedPropertiesWithUnionType.ts";

test("noComputedPropertiesWithUnionType", () => {
  const hasError = ruleTester({
    ruleFn: noComputedPropertiesWithUnionType,
    valid: [
      'const key: "a"; ({ [key]: 1 });',
      "const key: string; ({ [key]: 1 });",
      "const key: number; ({ [key]: 1 });",
      'const key: "a" | "b"; const data: Record<string, number> = {}; data[key] = 1;',
      "const sym: unique symbol; type T = { [sym]: string };",
    ],
    invalid: [
      {
        code: 'const key: "a" | "b"; ({ [key]: 1 });',
        error: message,
      },
      {
        code: "enum E { A, B } const key: E; ({ [key]: 1 });",
        error: message,
      },
      {
        code: 'const key: "a" | "b"; ({ [key]() {} });',
        error: message,
      },
    ],
  });
  equal(hasError, false);
});
