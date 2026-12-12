import { equal } from "node:assert/strict";
import { test } from "node:test";
import { ruleTester } from "tsl/ruleTester";
import { jsxKey, messages } from "./jsxKey.ts";

test("jsxKey", () => {
  const hasError = ruleTester({
    ruleFn: jsxKey,
    valid: [
      {
        tsx: true,
        code: "bar.map(el => <Bar key={el.id} baz={2} />)",
      },
      {
        tsx: true,
        code: "[{ id: 1 }].map(el => <Bar key={el.id} {...el} />)",
      },
      {
        tsx: true,
        code: "[{ key: 1, foo: 2 }].map(({ key, ...rest }) => <Bar key={key} {...rest} />)",
      },
      {
        tsx: true,
        code: `export const Foo = ({ foo }: Omit<{ key: string; foo: number }, "key">) => (
          <Bar key={foo} foo={foo} />
        )`,
      },
      {
        tsx: true,
        code: `export function Foo({ foo }: Omit<{ key: string; foo: number }, "key">) {
          return <Bar key={foo} foo={foo} />
        }`,
      },
    ],
    invalid: [
      {
        tsx: true,
        code: "bar.map(el => <Bar id={el.id} />)",
        error: messages.missingKey,
      },
      {
        tsx: true,
        code: "bar.mapNotNull(el => el ? <Bar id={el.id} /> : null)",
        error: messages.missingKey,
      },
      {
        tsx: true,
        code: `bar.mapNotNull(el => {
          switch (el.type) {
            case "BAZ": {
              if (el.foo !== 0) return <Bar id={el.id} />
            }
          }
        })`,
        error: messages.missingKey,
      },
      {
        tsx: true,
        code: `bar.mapNotNull(el => {
          if (el.foo === 0) return null
          else return el.content ?? <Bar id={el.id} /> 
        })`,
        error: messages.missingKey,
      },
      {
        tsx: true,
        code: "bar.map(el => <><Bar key={el.id} /></>)",
        error: messages.missingKey,
      },
      {
        tsx: true,
        code: "bar.map(el => <Bar baz={2} key={el.id}  />)",
        error: messages.keyFirst,
      },
      {
        tsx: true,
        code: "[{ key: 1, foo: 2 }].map(el => <Bar {...el} />)",
        errors: [{ message: messages.keySpread }, { message: messages.missingKey }],
      },
      {
        tsx: true,
        code: `export const Foo = ({ key, foo }: { key: string; foo: number }) => (
          <Bar key={key} foo={foo} />
        )`,
        error: messages.keyInProps,
      },
      {
        tsx: true,
        code: `export function Foo({ key, foo }: { key: string; foo: number }) {
          return <Bar key={key} foo={foo} />
        }`,
        error: messages.keyInProps,
      },
      {
        tsx: true,
        code: `export function Foo() {
          return <>{admin && data.slice(0, 10).map(el => (<Bar value={el} />))}</>
        }`,
        error: messages.missingKey,
      },
    ],
  });
  equal(hasError, false);
});
