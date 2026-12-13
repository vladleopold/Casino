import Link from "next/link";

export default function RegistrationPage() {
  return (
    <main className="prelaunch-page prelaunch-status-page">
      <header className="prelaunch-header">
        <Link href="/" className="prelaunch-brand"><span className="prelaunch-brand-mark">CP</span><span><strong>CASINO PROJECT</strong><small>Investment & platform development</small></span></Link>
        <Link href="/" className="prelaunch-header-cta">На головну <span>↗</span></Link>
      </header>
      <section className="prelaunch-status-detail">
        <div className="prelaunch-eyebrow"><span /> СТАТУС ПІДГОТОВКИ</div>
        <h1>Реєстрація гравців поки <em>недоступна</em></h1>
        <p>Це демонстраційний прототип майбутньої платформи. Юридична компанія, операторська ліцензія та виробнича платіжна інфраструктура ще не оформлені.</p>
        <div className="prelaunch-notice"><strong>РЕАЛЬНІ ГРОШІ НЕ ПРИЙМАЮТЬСЯ.</strong><span>Не вводьте паролі, платіжні реквізити, документи або інші персональні дані. Депозити, ставки, ігрові баланси та виплати вимкнені.</span></div>
        <div className="prelaunch-status-grid">
          <article><small>Юридична компанія</small><strong>Підготовка</strong><span>ТОВ ще не зареєстровано</span></article>
          <article><small>Інвестування</small><strong>Пошук equity-партнера</strong><span>Бюджет узгоджується</span></article>
          <article><small>Платформа</small><strong>Hybrid-концепція</strong><span>Лише демонстраційний режим</span></article>
          <article><small>Ліцензія PlayCity</small><strong>Не отримана</strong><span>Заявка не подана</span></article>
        </div>
        <Link href="/" className="prelaunch-button-primary">Повернутися до огляду <span>→</span></Link>
      </section>
      <footer className="prelaunch-footer"><span>CASINO PROJECT · ДЕМО-ПРОЄКТ · НЕ ЛІЦЕНЗОВАНО</span></footer>
    </main>
  );
}
