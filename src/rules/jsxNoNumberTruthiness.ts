import { defineRule } from "tsl";
import { SyntaxKind, TypeFlags } from "typescript";

export const message =
  "Don't use logical expression on a number inside JSX, you might render the character 0 instead of rendering nothing. Either use a ternary expression or more explicit condition";

export const jsxNoNumberTruthiness = defineRule(() => ({
  name: "arnaudBarre/jsxNoNumberTruthiness",
  visitor: {
    BinaryExpression(context, node) {
      if (node.operatorToken.kind !== SyntaxKind.AmpersandAmpersandToken) {
        return;
      }
      if (node.parent.kind !== SyntaxKind.JsxExpression) return;
      const type = context.checker.getTypeAtLocation(node.left);
      if (context.utils.typeOrUnionHasFlag(type, TypeFlags.NumberLike)) {
        context.report({ node, message });
      }
    },
  },
}));
