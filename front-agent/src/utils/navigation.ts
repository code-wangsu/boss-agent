export type Platform = "pc" | "mobile";
export function platformForPath(path: string): Platform {
  return path === "/m" || path.startsWith("/m/") ? "mobile" : "pc";
}
export function applicationLocation(
  platform: Platform,
  target: { productId: string; planId: string; itemId: string },
) {
  return {
    path: platform === "mobile" ? "/m/apply" : "/apply",
    query: {
      product_id: target.productId,
      plan_id: target.planId,
      item_id: target.itemId,
    },
  };
}
export function protectedDestination(fullPath: string, authenticated: boolean) {
  if (authenticated) return null;
  return {
    path: platformForPath(fullPath) === "mobile" ? "/m/login" : "/login",
    query: { redirect: fullPath },
  };
}
