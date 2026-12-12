import { core, defineConfig } from "tsl";
import { arnaudBarre } from "./dist/index.js";

export default defineConfig({
  ignore: ["/dist/"],
  rules: [
    ...arnaudBarre.all(),
    // oxlint has issues: https://github.com/oxc-project/oxc/issues/30588
    core.preferOptionalChain(),
  ],
});
