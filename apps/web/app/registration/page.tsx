import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";

import { LayoutShell } from "../components/layout-shell";
import { MobileDock } from "../components/mobile-dock";
import { RegistrationAuthPanel } from "../components/registration-auth-panel";
import { Reveal } from "../components/reveal";
import { SiteFooter } from "../components/site-footer";
import { TrackedButton } from "../components/tracked-button";
import { TrackedLink } from "../components/tracked-link";

export const metadata: Metadata = {
  title: "Вхід і реєстрація — SlotCity",
  description: "Швидкий вхід до SlotCity через доступні способи авторизації. Демо-ігри доступні без акаунта. Лише 21+.",
  alternates: { canonical: "/registration" },
  openGraph: {
    title: "Вхід і реєстрація — SlotCity",
    description: "Швидкий вхід до SlotCity або запуск демо без акаунта. Лише 21+.",
    url: "/registration",
    type: "website"
  }
};

const registrationSteps = [
  {
    id: "phone",
    title: "Телефон або email",
    body: "Створіть акаунт або увійдіть через доступний спосіб авторизації."
  },
  {
    id: "bonus",
    title: "Перевірте умови",
    body: "Перед грою ознайомтеся з правилами, умовами акцій та вимогами до гравців."
  },
  {
    id: "play",
    title: "Оберіть гру",
    body: "Демо можна запускати без акаунта. Для гри на реальні гроші потрібен особистий кабінет та передбачені законом перевірки."
  }
];

export default function RegistrationPage() {
  return (
    <LayoutShell route="registration">
      <main className="slotcity-home slotcity-route-page slotcity-registration-page">
        <div className="slotcity-page-glow slotcity-page-glow-gold" />
        <div className="slotcity-page-glow slotcity-page-glow-green" />

        <section className="slotcity-registration-hero">
          <Reveal className="slotcity-registration-copy" data-block-id="registration-hero" delay={0.02}>
            <span className="slotcity-section-kicker">Вхід у SlotCity</span>
            <h1>Швидкий вхід або демо без акаунта</h1>
            <p>
              Увійдіть через доступний спосіб авторизації, щоб продовжити гру на реальні гроші
              після необхідних перевірок. Хочете спробувати гру? Демо доступне без створення акаунта.
            </p>
            <div className="slotcity-hero-actions">
              <TrackedButton className="slotcity-cta slotcity-cta-primary" event="cta_clicked" payload={{ properties: { route: "registration", placement: "hero_primary" } }}>
                Створити акаунт
              </TrackedButton>
              <TrackedLink href="/catalog" className="slotcity-cta slotcity-cta-secondary" event="cta_clicked" payload={{ properties: { route: "registration", placement: "guest_demo_catalog" } }}>
                Грати в демо без акаунта
              </TrackedLink>
            </div>
            <div className="slotcity-chip-row">
              <span>Email / пароль</span>
              <span>Google — якщо доступний</span>
              <span>Демо без акаунта</span>
            </div>
          </Reveal>

          <Reveal className="slotcity-registration-media" delay={0.08}>
            <Image
              src="/slotcity/assets/promos/welcome-lucky-season-slider.webp"
              alt="SlotCity"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 620px"
              className="slotcity-hero-image"
            />
            <div className="slotcity-hero-overlay" />
            <div className="slotcity-registration-panel">
              <span className="slotcity-section-kicker">SlotCity</span>
              <strong>Оберіть зручний спосіб входу</strong>
              <p>Для гри на реальні гроші діють обов’язкові вимоги до особистого кабінету та перевірки гравця.</p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <Suspense fallback={null}>
              <RegistrationAuthPanel />
            </Suspense>
          </Reveal>
        </section>

        <Reveal className="slotcity-editorial-grid" delay={0.12}>
          <h2 className="slotcity-sr-only">Як почати грати в SlotCity</h2>
          {registrationSteps.map((item) => (
            <article key={item.id} className="slotcity-live-info-card">
              <span className="slotcity-section-kicker">Крок</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </Reveal>

        <Reveal className="slotcity-registration-links" delay={0.16}>
          <TrackedLink href="/catalog" className="slotcity-registration-link-tile" event="cta_clicked" payload={{ properties: { route: "registration", placement: "catalog_tile" } }}>
            <strong>Слоти</strong>
            <span>Демо та каталог ігор</span>
          </TrackedLink>
          <TrackedLink href="/live" className="slotcity-registration-link-tile" event="cta_clicked" payload={{ properties: { route: "registration", placement: "live_tile" } }}>
            <strong>Live</strong>
            <span>Відкрити live-зали</span>
          </TrackedLink>
          <TrackedLink href="/tournaments" className="slotcity-registration-link-tile" event="cta_clicked" payload={{ properties: { route: "registration", placement: "tournaments_tile" } }}>
            <strong>Турніри</strong>
            <span>Дивитися активні кампанії</span>
          </TrackedLink>
        </Reveal>

        <SiteFooter route="registration" />
        <MobileDock />
      </main>
    </LayoutShell>
  );
}
