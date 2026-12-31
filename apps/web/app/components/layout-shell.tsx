"use client";

import { Suspense, lazy, useEffect, useState } from "react";
import { DomInspector } from "./dom-inspector";
import { Header } from "./header";
import { SiteSectionNav } from "./site-section-nav";

const Sidebar = lazy(() =>
  import("./sidebar").then((module) => ({ default: module.Sidebar }))
);

export function LayoutShell({
  children,
  route
}: {
  children: React.ReactNode;
  route?: string;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const handleOpenMenu = () => setIsSidebarOpen(true);
    window.addEventListener("open-sidebar", handleOpenMenu);
    return () => window.removeEventListener("open-sidebar", handleOpenMenu);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isSidebarOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isSidebarOpen]);

  return (
    <>
      <Suspense fallback={null}>
        {isSidebarOpen ? (
          <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        ) : null}
      </Suspense>
      <div className="slotcity-layout-shell">
        <Suspense fallback={<div className="slotcity-header-fallback" aria-hidden="true" />}>
          <Header onMenuClick={() => setIsSidebarOpen(true)} route={route} />
        </Suspense>
        <Suspense fallback={<div className="slotcity-section-nav-fallback" aria-hidden="true" />}>
          <SiteSectionNav route={route} />
        </Suspense>
        <DomInspector />
        {children}
      </div>
    </>
  );
}
