import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { jsxNoNumberTruthiness, message } from "./jsxNoNumberTruthiness.ts";

test("jsxNoNumberTruthiness", () => {
  const hasError = ruleTester({
    ruleFn: jsxNoNumberTruthiness,
    valid: [
      { tsx: true, code: "const loading: boolean; <>{loading && 'Ok'}</>" },
      { tsx: true, code: "const loading: boolean | undefined; <>{loading && 'Ok'}</>" },
      { tsx: true, code: "const list: string[]; <>{list.length > 0 && 'Ok'}</>" },
    ],
    invalid: [
      {
        tsx: true,
        code: "const list: string[]; <>{list.length && 'Not ok'}</>",
        error: message,
      },
      {
        tsx: true,
        code: "const num: number; <>{num && 'Not ok'}</>",
        error: message,
      },
    ],
  });
  equal(hasError, false);
});
