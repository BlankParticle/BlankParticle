import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SiteFooter } from "./site-footer.tsx";
import { SiteHeader } from "./site-header.tsx";
import { Starfield } from "./starfield.tsx";

export function SiteLayout({ children }: { children: ReactNode }) {
  const isHome = useRouterState({ select: (state) => state.location.pathname === "/" });
  return (
    <div className={isHome ? "home" : "flex min-h-screen flex-col"}>
      {isHome && <Starfield />}
      <SiteHeader />
      <main
        className={
          isHome
            ? undefined
            : "mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-5 py-12 sm:gap-16 sm:px-8 sm:py-16"
        }
      >
        {children}
      </main>
      {isHome && <SiteFooter />}
    </div>
  );
}
