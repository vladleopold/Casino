"use client";

import { Suspense, useEffect, useState } from "react";
import { DomInspector } from "./dom-inspector";
import { Header } from "./header";
import { SiteSectionNav } from "./site-section-nav";
import { Sidebar } from "./sidebar";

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
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      </Suspense>
      <div className="slotcity-layout-shell">
        <div
          role="status"
          aria-live="polite"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: "6px 14px",
            padding: "10px 18px",
            background: "linear-gradient(90deg, #3b2411, #513715)",
            borderBottom: "1px solid rgba(255, 209, 90, 0.35)",
            color: "#fff4d6",
            fontSize: "13px",
            lineHeight: 1.45,
            textAlign: "center"
          }}
        >
          <strong>ДЕМО-ПРОТОТИП — НЕ ДІЮЧЕ КАЗИНО</strong>
          <span>Ліцензію оператора PlayCity для цього проєкту не отримано. Реєстрація гравців, депозити, ставки та виплати вимкнені.</span>
        </div>
        <Suspense fallback={null}>
          <Header
            onMenuClick={() => setIsSidebarOpen(true)}
            route={route}
          />
        </Suspense>
        <Suspense fallback={null}>
          <SiteSectionNav route={route} />
        </Suspense>
        <DomInspector />
        {children}
      </div>
    </>
  );
}
