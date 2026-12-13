import Link from "next/link";

const steps = [
  { number: "01", title: "Інвестиційна структура", body: "Пошук equity-партнера, погодження часток, корпоративних прав і підтвердження джерел коштів." },
  { number: "02", title: "Юридична компанія", body: "Створення українського ТОВ, індивідуальний статут, корпоративний договір і формування капіталу." },
  { number: "03", title: "Бренд та домен", body: "Вибір самостійної назви, перевірка торговельної марки та оформлення домену." },
  { number: "04", title: "Технологічна готовність", body: "Hybrid-платформа, безпека, сертифікація, українська production-інфраструктура та інтеграція з ДСОМ." },
  { number: "05", title: "Ліцензування", body: "Підготовка й подання повного пакета документів на операторську ліцензію PlayCity." },
  { number: "06", title: "Запуск", body: "Початок роботи лише після отримання всіх необхідних дозволів для відповідних країн." }
];

export default function HomePage() {
  return (
    <main className="prelaunch-page">
      <div className="prelaunch-orb prelaunch-orb-one" />
      <div className="prelaunch-orb prelaunch-orb-two" />
      <header className="prelaunch-header">
        <Link href="/" className="prelaunch-brand" aria-label="Casino Project home">
          <span className="prelaunch-brand-mark">CP</span>
          <span><strong>CASINO PROJECT</strong><small>Investment & platform development</small></span>
        </Link>
        <nav className="prelaunch-nav" aria-label="Навігація проєкту">
          <a href="#model">Модель</a><a href="#roadmap">Дорожня карта</a><Link href="/registration">Статус</Link>
        </nav>
        <Link href="/registration" className="prelaunch-header-cta">Статус проєкту <span>↗</span></Link>
      </header>
      <section className="prelaunch-hero">
        <div className="prelaunch-hero-copy">
          <div className="prelaunch-eyebrow"><span /> ІНВЕСТИЦІЙНИЙ ПРОЄКТ · УКРАЇНА</div>
          <h1>Платформа онлайн-казино на етапі <em>підготовки</em></h1>
          <p>Розробляємо бізнесову та технічну основу майбутнього ліцензованого оператора: власний інтерфейс, hybrid-архітектуру, інтеграції з ігровими провайдерами та пакет документів для інвестора й PlayCity.</p>
          <div className="prelaunch-actions">
            <Link href="/registration" className="prelaunch-button-primary">Переглянути статус <span>→</span></Link>
            <a href="https://playcity.gov.ua/diialnist-u-sferi-litsenzuvannia/administratyvni-posluhy" target="_blank" rel="noreferrer" className="prelaunch-button-secondary">Вимоги PlayCity ↗</a>
          </div>
        </div>
        <aside className="prelaunch-status-card">
          <div className="prelaunch-status-top"><span className="prelaunch-status-dot" /><span>ПОТОЧНИЙ СТАТУС</span><b>PRE-LAUNCH</b></div>
          <div className="prelaunch-status-title">Демонстраційний прототип</div>
          <p>Публічний інтерфейс для обговорення продукту, технічної моделі та інвестиційної структури.</p>
          <div className="prelaunch-status-divider" />
          <div className="prelaunch-status-row"><span>Операторська ліцензія</span><strong>Не отримана</strong></div>
          <div className="prelaunch-status-row"><span>Юридична компанія</span><strong>Не зареєстрована</strong></div>
          <div className="prelaunch-status-row"><span>Реальні платежі</span><strong>Вимкнені</strong></div>
          <div className="prelaunch-status-row"><span>Реєстрація гравців</span><strong>Вимкнена</strong></div>
        </aside>
      </section>
      <section className="prelaunch-notice" role="note">
        <strong>ВАЖЛИВО: ЦЕ НЕ ДІЮЧЕ КАЗИНО.</strong>
        <span>Проєкт не має операторської ліцензії PlayCity. Реєстрація гравців, депозити, ставки, ігрові баланси та виплати недоступні. Не надсилайте персональні чи платіжні дані.</span>
      </section>
      <section className="prelaunch-model" id="model">
        <div className="prelaunch-section-heading"><div><span className="prelaunch-section-kicker">БІЗНЕС-МОДЕЛЬ</span><h2>Три напрями побудови продукту</h2></div><p>Поточні матеріали — концепція та прототип, а не підтвердження чинної ліцензії, договорів або інтеграцій.</p></div>
        <div className="prelaunch-model-grid">
          <article className="prelaunch-model-card"><span className="prelaunch-card-number">01 / OPERATOR</span><div className="prelaunch-card-icon">◇</div><h3>Операторська компанія</h3><p>Українське ТОВ, equity-інвестиції, прозора структура власності, підтверджений капітал і заявка на ліцензію казино в мережі Інтернет.</p><span className="prelaunch-card-tag">Підготовка документів</span></article>
          <article className="prelaunch-model-card"><span className="prelaunch-card-number">02 / HYBRID PLATFORM</span><div className="prelaunch-card-icon">⌘</div><h3>Власна платформа + провайдери</h3><p>Власний frontend, backend та адміністративна частина. Сторонні ігрові продукти — лише за договорами та після необхідних перевірок.</p><span className="prelaunch-card-tag">Технічний прототип</span></article>
          <article className="prelaunch-model-card"><span className="prelaunch-card-number">03 / MARKETS</span><div className="prelaunch-card-icon">◎</div><h3>Україна та міжнародні ринки</h3><p>Українська ліцензія для роботи в межах українських правил. Кожна інша країна потребує окремої юридичної оцінки та, за потреби, місцевого дозволу.</p><span className="prelaunch-card-tag">Поетапне розширення</span></article>
        </div>
      </section>
      <section className="prelaunch-roadmap" id="roadmap">
        <div className="prelaunch-section-heading"><div><span className="prelaunch-section-kicker">ПЛАН РЕАЛІЗАЦІЇ</span><h2>Від інвестиції до ліцензованого запуску</h2></div><p>Перехід між етапами відбувається після документального підтвердження попередніх умов.</p></div>
        <div className="prelaunch-roadmap-list">{steps.map((step) => <article className="prelaunch-roadmap-item" key={step.number}><span className="prelaunch-roadmap-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.body}</p></div><span className="prelaunch-roadmap-state">ЗАПЛАНОВАНО</span></article>)}</div>
      </section>
      <footer className="prelaunch-footer">
        <div className="prelaunch-brand prelaunch-footer-brand"><span className="prelaunch-brand-mark">CP</span><span><strong>CASINO PROJECT</strong><small>Демонстраційний інвестиційний проєкт</small></span></div>
        <p>Не є організатором азартних ігор. Не приймає ставки або кошти. Будь-який запуск можливий лише після належного ліцензування.</p>
        <span>© 2026 · PRE-LAUNCH</span>
      </footer>
    </main>
  );
}
