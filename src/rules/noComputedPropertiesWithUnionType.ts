import { defineRule } from "tsl";
import { SyntaxKind, TypeFlags } from "typescript";

export const message =
  "Computed properties with union types are unsafe. Do `data[key] = value` instead";

// TS widens `{ [key]: value }` to an index signature when `key` is a union,
// so the object is assignable to types it doesn't satisfy:
// https://www.typescriptlang.org/play/?#code/C4TwDgpgBA0hJQLxQEQEMVQD6oEYoFgAoUSKAeVwCskoAFNAJ2AEs0AbAHgCUIBjAPaMAJpzggANFADeUAGYCBALigA7AK4BbXBEZQAvgD5DAbmLFh-dk2iDVAZ2BQA1vBXizRS32uNbAhyc0FXQUT29ff0CodVU-a2AIYXEQvkwcFGEwiysbKDtHfNTsomIAejKoADkhTQ4oHQALNAA3FgF1RmICoIBGFUoaZFlgmSgQAXZlPCZMfQNPCqgAMTQWdnsoAHdGiFUY+xZVAHN8gU0wdUThF3htxpY+RqgWTbQY1XbVboDCtAAmAbUWiyADarhAAF0VLIJlMQrhZgYFuVKgARCBgV6JTYAUToAGEGhAjqc0GAwOwWEkXvtgA9NnZEgAPYA-aJoADMQKGY0YaFUwnOMPGk2mKERjDmKKISxq2yYnxOUAgLT28iEUGAAmAHHYCGEryoAiOTliX3ZfwALDyQVBQbF4mhruJoWM4eLJdL9J5UVAAOpCZybFhyLW7W4IVQ6qACj4Wog9WMAVltw3taDdsLFCKR8x9lqCADY02NQXws6L4TMpciC6VZZUAEJXcOvbZBzYAfgAhIWoAJqKXpPXB1RwfBIXaPbna6PqA64hAEklXdOczW5p4gA
export const noComputedPropertiesWithUnionType = defineRule(() => ({
  name: "arnaudBarre/noComputedPropertiesWithUnionType",
  visitor: {
    ComputedPropertyName(context, node) {
      if (node.parent.parent.kind === SyntaxKind.TypeLiteral) return;
      const type = context.checker.getTypeAtLocation(node.expression);
      if (context.utils.typeHasFlag(type, TypeFlags.Union)) {
        context.report({ node, message });
      }
    },
  },
}));
