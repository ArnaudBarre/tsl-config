import { defineRule } from "tsl";
import { SyntaxKind, TypeFlags } from "typescript";

// Parameters typed `any` by their context (ex: `.map((item) => ...)` on an `any[]`)
// are not reported by noImplicitAny, so `any` silently spreads.
export const message =
  "This parameter is `any` from its context. Fix the source type or write `: any` to make it explicit.";

export const noContextualAnyParam = defineRule(() => ({
  name: "arnaudBarre/noContextualAnyParam",
  visitor: {
    Parameter(context, node) {
      if (node.type) return;
      if (
        node.parent.kind !== SyntaxKind.ArrowFunction
        && node.parent.kind !== SyntaxKind.FunctionExpression
      ) {
        return;
      }
      const type = context.checker.getTypeAtLocation(node.name);
      if (type.flags !== TypeFlags.Any) return;
      context.report({ node, message });
    },
  },
}));
