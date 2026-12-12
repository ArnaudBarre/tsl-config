import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { jsxFragmentCheckChildren, message } from "./jsxFragmentCheckChildren.ts";

test("jsxFragmentCheckChildren", () => {
  const hasError = ruleTester({
    ruleFn: jsxFragmentCheckChildren,
    valid: [
      {
        tsx: true,
        code: "const loading: boolean | undefined; <>{loading && 'Ok'}</>",
      },
      {
        tsx: true,
        code: "const list = [1, '2', false]; <>{list}</>",
      },
    ],
    invalid: [
      {
        tsx: true,
        code: "const obj = { foo: 'bar' }; <>{obj}</>",
        error: message,
      },
      {
        tsx: true,
        code: "const array = [{ foo: 'bar' }]; <>{array}</>",
        error: message,
      },
    ],
  });
  equal(hasError, false);
});
