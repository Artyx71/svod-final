export default function Hero() {
  return (
    <section className="hero-screen" id="start" aria-label="Выбор сценария строительства">
    <div className="hero-overview site-width">
      <div className="overview-heading">
        <p className="site-kicker">Свой дом. Свой путь.</p>
        <h1 id="overview-title">У каждого дома <em>своё начало.</em></h1>
        <p>На каком этапе вы сейчас? Выберите сценарий, чтобы продолжить.</p>
      </div>
      <div className="overview-selection">
        <div className="overview-arc" aria-hidden="true"><div className="dial-rim"></div><div className="dial-ticks"></div></div>
        <ul className="overview-grid" aria-label="Сценарии строительства">
          <li className="overview-item">
            <div className="overview-model" data-overview-view="">
              <span className="model-status">Загружаем 3D-модель…</span>
            </div>
            <a className="overview-choice" href="#options" data-overview-scenario="0">
              <strong>Уже есть проект</strong>
              <span>Открыть сценарий <svg className="ui-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span>
            </a>
          </li>
          <li className="overview-item">
            <div className="overview-model" data-overview-view="">
              <span className="model-status">Загружаем 3D-модель…</span>
            </div>
            <a className="overview-choice" href="#options" data-overview-scenario="1">
              <strong>Строю с нуля</strong>
              <span>Открыть сценарий <svg className="ui-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span>
            </a>
          </li>
          <li className="overview-item">
            <div className="overview-model" data-overview-view="">
              <span className="model-status">Загружаем 3D-модель…</span>
            </div>
            <a className="overview-choice" href="#options" data-overview-scenario="2">
              <strong>Ищу готовый проект</strong>
              <span>Открыть сценарий <svg className="ui-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span>
            </a>
          </li>
          <li className="overview-item">
            <div className="overview-model" data-overview-view="">
              <span className="model-status">Загружаем 3D-модель…</span>
            </div>
            <a className="overview-choice" href="#options" data-overview-scenario="3">
              <strong>Изучаю варианты</strong>
              <span>Открыть сценарий <svg className="ui-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span>
            </a>
          </li>
        </ul>
      </div>
      <p className="overview-hint">Перетащите модель, чтобы повернуть <span aria-hidden="true">·</span> Нажмите, чтобы открыть сценарий</p>
      <div className="hero-footer overview-footer"><span>СВОД / Строительство частных домов</span><a href="#about">Листайте вниз <span aria-hidden="true">↓</span></a></div>
    </div>
    <div className="site-hero site-width" id="options" tabIndex="-1" role="region" aria-labelledby="hero-title" hidden>
      <a className="hero-back" href="#start" data-hero-back=""><svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>Все сценарии</a>
        <svg width="0" height="0" className="hero-feature-symbols" aria-hidden="true"><defs>
          <path id="feature-audit" d="M14 3H6v18h12V7l-4-4v4h4M8.5 13l2.4 2.4 4.5-4.9"/>
          <path id="feature-estimate" d="M6 3.5h12v17H6zM9 7h6m-6 4h1m4 0h1m-6 3h1m4 0h1m-6 3h1m4 0h1"/>
          <path id="feature-build" d="m4 18 8.5-8.5 2 2L6 20zM11 5l2-2 7 7-2 2zM13 7l-2 2"/>
          <path id="feature-design" d="M4 20V4h10M4 16h4m-4-4h3m-3-4h4m11-1 2 2-8 8-3 1 1-3z"/>
          <path id="feature-base" d="m3 13 9-5 9 5-9 5zM3 13v4l9 5 9-5v-4M7 10V5m10 5V5m-5 3V3m0 15v4"/>
          <path id="feature-modern" d="M3 20h18M5 20V6h14v14M4 6h16M5 12h14m-9 0v8m5-8v8"/>
          <path id="feature-chalet" d="M3 20h18M5 20V10m14 0v10M3 11l9-8 9 8M9 20v-6h6v6"/>
          <path id="feature-minimal" d="M3 20h18M5 20V9l11-3v14m0-10 3 2v8M9 20v-5h3v5"/>
          <path id="feature-catalog" d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/>
          <path id="feature-stages" d="M4 19h5v-5h5V9h5V4m-5 0h5v5"/>
          <path id="feature-built" d="m3 11 9-8 9 8m-2-2v11H5V9m4 5 2 2 4-4"/>
        </defs></svg>
      <div className="hero-stage" id="main-models">
        <div className="hero-scenario-copy" id="hero-scenario">
          <h2 id="hero-title" data-hero-name="" aria-live="polite">Уже есть проект</h2>
          <p data-hero-description="">Построим дом по вашему проекту. Проверим документацию, подготовим смету и согласуем этапы работ.</p>
          <ul className="hero-features" aria-label="Что входит в сценарий">
            <li><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><use href="#feature-audit"/></svg><span>Аудит проекта</span></li>
            <li><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><use href="#feature-estimate"/></svg><span>Детальная смета</span></li>
            <li><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><use href="#feature-build"/></svg><span>Строительство</span></li>
          </ul>
          <a className="site-button site-button-filled" data-hero-open="" href="#application" aria-haspopup="dialog">Рассчитать стоимость</a>
        </div>
        <div className="hero-visual">
        <div className="section-dial hero-dial" data-dial="">
            <div className="dial-arc" aria-hidden="true"><div className="dial-rim"></div><div className="dial-ticks"></div></div>
            <div className="dial-bar">
              <ol className="dial-tabs" aria-label="Сценарии"><li><button type="button" className="dial-tab" aria-controls="hero-scenario" data-hero-tab="0" aria-pressed="true"><span>Уже есть проект</span></button></li><li><button type="button" className="dial-tab" aria-controls="hero-scenario" data-hero-tab="1" aria-pressed="false"><span>Строю <br />с нуля</span></button></li><li><button type="button" className="dial-tab" aria-controls="hero-scenario" data-hero-tab="2" aria-pressed="false"><span>Ищу готовый проект</span></button></li><li><button type="button" className="dial-tab" aria-controls="hero-scenario" data-hero-tab="3" aria-pressed="false"><span>Изучаю варианты</span></button></li></ol>
            </div>
          </div>
          <div className="hero-orbit" data-hero-orbit="" aria-label="Интерактивная модель выбранного сценария">
            <div className="hero-model-frame">
              <div className="hero-model-canvas" data-hero-canvas=""></div>
              <p className="model-status" data-hero-status="" role="status">Загружаем 3D-модель…</p>
            </div>
            <p className="hero-model-hint" data-hero-hint="" hidden>Перетащите модель для поворота на 45° в любую сторону</p>
          </div>
          <p className="hero-figure-caption" data-hero-caption="">Строительство по вашему проекту</p>
        </div>
      </div>
      <div className="hero-footer"><span>СВОД / Строительство частных домов</span></div>
    </div>
    </section>
  );
}
