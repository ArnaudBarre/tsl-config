import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { arrayCallbackReturn, messages } from "./arrayCallbackReturn.ts";

test("arrayCallbackReturn", () => {
  const hasError = ruleTester({
    ruleFn: arrayCallbackReturn,
    valid: [
      "[0, 1, undefined].map((x) => x)",
      "[0, 1, 2].every((x) => { return x > 0 })",
      "[0, 1, 2, undefined].flatMap((x) => { return typeof x === 'number' ? x : [x] })",
      "[0, 1, 2, undefined].map<number | undefined>((x) => { return x })",
    ],
    invalid: [
      {
        code: `[0, 1, 2].map((x) => { 
  switch (x) {
    case 0:
      return 'zero';
    case 1:
      return 'one';
  }
})
      `,
        error: messages.addTypeAnnotation,
      },
      {
        code: "[0, 1, 2, undefined].some((x) => { return x })",
        error: messages.shouldBeBoolean,
      },
      {
        code: "[{ a: [1] }, { a: [2] }, { a: undefined }].flatMap((x) => { return x.a })",
        error: messages.flatMap,
      },
    ],
  });
  equal(hasError, false);
});
