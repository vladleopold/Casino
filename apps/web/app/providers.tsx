"use client";

import { Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { SessionProvider } from "next-auth/react";

import { getAppKind } from "../lib/app-kind";
import { SlotcityAnalyticsProvider } from "./components/analytics-context";
import { SlotcityAccountProvider, useSlotcityAccount } from "./components/account-context";
import { ConsentBanner } from "./components/consent-banner";
import { StickyDepositCta } from "./components/sticky-deposit-cta";

const DepositModal = lazy(() =>
  import("./components/deposit-modal").then((module) => ({ default: module.DepositModal }))
);

function StorefrontOverlays() {
  const { isDepositModalOpen } = useSlotcityAccount();
  const [hasOpenedDepositModal, setHasOpenedDepositModal] = useState(false);

  useEffect(() => {
    if (isDepositModalOpen) {
      setHasOpenedDepositModal(true);
    }
  }, [isDepositModalOpen]);

  return (
    <>
      <ConsentBanner />
      {hasOpenedDepositModal ? (
        <Suspense fallback={null}>
          <DepositModal />
        </Suspense>
      ) : null}
      <StickyDepositCta />
    </>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  if (getAppKind() === "ops") {
    return <SessionProvider refetchOnWindowFocus={false}>{children}</SessionProvider>;
  }

  return (
    <SlotcityAnalyticsProvider>
      <SessionProvider refetchOnWindowFocus={false}>
        <SlotcityAccountProvider>
          {children}
          <StorefrontOverlays />
        </SlotcityAccountProvider>
      </SessionProvider>
    </SlotcityAnalyticsProvider>
  );
}
