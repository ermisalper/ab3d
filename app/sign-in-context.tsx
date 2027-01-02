"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { BrandId } from "./brand";
import { signInLink, type SignInMode } from "./sign-in-link";

const SignInContext = createContext<SignInMode>("platform");

/** Set once in the root layout with the mode the server determined (see sign-in-mode.ts). */
export function SignInProvider({ mode, children }: { mode: SignInMode; children?: ReactNode }) {
  return <SignInContext.Provider value={mode}>{children}</SignInContext.Provider>;
}

/** Sign-in link for the current host; null when this host offers no sign-in (then show no link). */
export function useSignIn() {
  const mode = useContext(SignInContext);
  return { mode, signInHref: (returnTo: string, brand?: BrandId) => signInLink(mode, returnTo, brand) };
}
