# @arnaud-barre/tsl-config [![npm](https://img.shields.io/npm/v/@arnaud-barre/tsl-config)](https://www.npmjs.com/package/@arnaud-barre/tsl-config)

Custom type-aware rules for https://github.com/ArnaudBarre/tsl
To be used with https://npmx.dev/package/@arnaud-barre/oxlint-config

## Install

```sh
bun add -D tsl @arnaud-barre/tsl-config typescript@6
```

```js
// tsl.config.ts
import { arnaudBarre } from "@arnaud-barre/tsl-config";
import { core, defineConfig } from "tsl";

export default defineConfig({
  rules: [
    ...arnaudBarre.all(),
    // oxlint has issues: https://github.com/oxc-project/oxc/issues/30588
    core.preferOptionalChain(),
  ],
});
```

```json
// package.json
"scripts": {
  "tsc": "tsl"
}
```

## TS config

```json
{
  "compilerOptions": {
    "plugins": [{ "name": "tsl/plugin" }]
  }
}
```

### Custom rules

- arrayCallbackReturn: Ensure array callbacks that require a return value (map, filter, find, some, ...) don't have undefined in their return type
- jsxFragmentCheckChildren: Validates that JSX shorthand fragment children match ReactNode type to workaround https://github.com/microsoft/TypeScript/issues/62358
- jsxKey: Validate JSX has key prop when in array or iterator
- jsxNoNumberTruthiness: Disallow `list.length && ...` in JSX
- noComputedPropertiesWithUnionType: Disallow `{ [key]: value }` when `key` is a union, which TS widens to an index signature that's assignable to types the object doesn't satisfy. Use `data[key] = value` instead. [Feature request on oxlint](https://github.com/oxc-project/oxc/issues/30593)
- noContextualAnyParam: Disallow callback parameters typed `any` by their context (ex: `.map((item) => ...)` on an `any[]`), which `noImplicitAny` doesn't report. Write `: any` to make it explicit
- noUselessNullishCoalescing: Catch `?? null` when the left side can't be `undefined` and `?? undefined` when it can't be `null`. [Feature request on oxlint](https://github.com/oxc-project/oxc/issues/30698)
- unusedExport: Detect exports that are never imported (project-wide rule, CLI only). Only relative imports with full paths (`./foo.ts`) are tracked, re-exported names are counted as used but not checked themselves, `require` is not supported, and `export default` in `*.config.*` files is allowed
