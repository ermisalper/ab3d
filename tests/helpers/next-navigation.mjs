// Only the framework routing adapter is substituted (like next-link.mjs): usePathname reads the
// simulated window.location of the mounted test. Application components are imported unchanged.
export function usePathname() {
  return globalThis.window?.location?.pathname ?? "/";
}
