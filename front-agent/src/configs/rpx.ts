import type { Plugin } from "postcss";

export function convertRpxValue(value: string): string {
  return value.replace(/(-?\d*\.?\d+)rpx\b/g, (_, size: string) => {
    const value = Number(size);
    const viewport = Number(((value / 750) * 100).toFixed(6));
    // Match the mobile shell's 720px maximum width, including direct /m access on PC.
    const maximum = Number(((value / 750) * 720).toFixed(6));
    return `${value < 0 ? "max" : "min"}(${viewport}vw, ${maximum}px)`;
  });
}

/** Only application mobile styles use rpx; desktop and vendor CSS stay untouched. */
export function mobileRpxPlugin(): Plugin {
  return {
    postcssPlugin: "front-agent-mobile-rpx",
    Declaration(declaration) {
      const file = declaration.source?.input.file?.replace(/\\/g, "/") ?? "";
      if (file.endsWith("/styles/mobile.css"))
        declaration.value = convertRpxValue(declaration.value);
    },
  };
}
