import { LayoutShell } from "../components/layout-shell";
import { MobileDock } from "../components/mobile-dock";
import { SiteFooter } from "../components/site-footer";

export default function RegistrationPage() {
  return (
    <LayoutShell route="registration">
      <main className="slotcity-home slotcity-route-page slotcity-registration-page">
        <div className="slotcity-page-glow slotcity-page-glow-gold" />
        <div className="slotcity-page-glow slotcity-page-glow-green" />

        <section className="slotcity-registration-hero">
          <div className="slotcity-registration-copy">
            <span className="slotcity-section-kicker">Підготовка проєкту</span>
            <h1>Реєстрація поки недоступна</h1>
            <p>
              Це демонстраційний прототип майбутньої платформи. Проєкт проходить
              юридичну та технічну підготовку до ліцензування. На цьому етапі ми
              не створюємо акаунти гравців, не збираємо платіжні дані та не
              приймаємо депозити, ставки або заявки на виплату.
            </p>
            <div className="slotcity-chip-row">
              <span>Демо-режим</span>
              <span>Без реальних коштів</span>
              <span>Запуск після ліцензування</span>
            </div>
          </div>

          <div className="slotcity-registration-media">
            <div className="slotcity-registration-panel">
              <span className="slotcity-section-kicker">Статус</span>
              <strong>Готуємо платформу до запуску</strong>
              <p>
                Реєстрація, каса та реальні ігрові операції будуть доступні
                лише після отримання необхідних дозволів і завершення
                регуляторної перевірки.
              </p>
            </div>
          </div>
        </section>

        <section className="slotcity-editorial-grid">
          <article className="slotcity-live-info-card">
            <span className="slotcity-section-kicker">Етап 1</span>
            <h3>Юридична підготовка</h3>
            <p>Реєстрація оператора, підтвердження капіталу та підготовка документів для PlayCity.</p>
          </article>
          <article className="slotcity-live-info-card">
            <span className="slotcity-section-kicker">Етап 2</span>
            <h3>Технічна підготовка</h3>
            <p>Тестування платформи, безпеки, інтеграцій та вимог державного моніторингу.</p>
          </article>
          <article className="slotcity-live-info-card">
            <span className="slotcity-section-kicker">Етап 3</span>
            <h3>Запуск після дозволів</h3>
            <p>Реальні акаунти й фінансові операції не активуються до завершення всіх обов'язкових процедур.</p>
          </article>
        </section>

        <SiteFooter route="registration" />
        <MobileDock />
      </main>
    </LayoutShell>
  );
}
