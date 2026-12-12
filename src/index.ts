import { createRulesSet } from "tsl";
import { arrayCallbackReturn } from "./rules/arrayCallbackReturn.ts";
import { jsxFragmentCheckChildren } from "./rules/jsxFragmentCheckChildren.ts";
import { jsxKey } from "./rules/jsxKey.ts";
import { jsxNoNumberTruthiness } from "./rules/jsxNoNumberTruthiness.ts";
import { noComputedPropertiesWithUnionType } from "./rules/noComputedPropertiesWithUnionType.ts";
import { noContextualAnyParam } from "./rules/noContextualAnyParam.ts";
import { noUselessNullishCoalescing } from "./rules/noUselessNullishCoalescing.ts";
import { unusedExport } from "./rules/unusedExport.ts";

// tsl-ignore arnaudBarre/unusedExport
export const arnaudBarre = createRulesSet({
  arrayCallbackReturn,
  jsxFragmentCheckChildren,
  jsxKey,
  jsxNoNumberTruthiness,
  noComputedPropertiesWithUnionType,
  noContextualAnyParam,
  noUselessNullishCoalescing,
  unusedExport,
});
