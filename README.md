# @arnaud-barre/tsl-config [![npm](https://img.shields.io/npm/v/@arnaud-barre/tsl-config)](https://www.npmjs.com/package/@arnaud-barre/tsl-config)

Custom type-aware rules for https://github.com/ArnaudBarre/tsl
To be used with https://npmx.dev/package/@arnaud-barre/oxlint-config

## Install

```sh
bun add -D tsl @arnaud-barre/tsl-config
```

```js
// tsl.config.ts
import { allRules } from "@arnaud-barre/tsl-config";
import { defineConfig } from "tsl";

export default defineConfig({
  rules: [...allRules],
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
