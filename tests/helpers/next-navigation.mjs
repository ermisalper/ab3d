// Only the framework routing adapter is substituted (like next-link.mjs): usePathname and useSearchParams read the
// simulated window.location of the mounted test. Application components are imported unchanged.
export function usePathname() {
  return globalThis.window?.location?.pathname ?? "/";
}
export function useSearchParams() {
  return new URLSearchParams(globalThis.window?.location?.search ?? "");
}
