import { beforeEach } from "vitest";
import { config } from "@vue/test-utils";
import { i18n } from "../src/configs/i18n";
import { registerDirectives } from "../src/directives";

config.global.plugins = [i18n, { install: registerDirectives }];
beforeEach(() => {
  i18n.global.locale.value = "zh-CN";
});
