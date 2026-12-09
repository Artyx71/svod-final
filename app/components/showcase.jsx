export default function Showcase() {
  return (
    <section className="showcase" id="already-built" aria-labelledby="showcase-title">
      <div className="showcase-wrap">
        <header className="showcase-heading"><p className="site-kicker">Реализованные проекты</p><h2 id="showcase-title" tabIndex="-1">Уже построили</h2><p className="section-lead">Рассмотрите дом снаружи и загляните внутрь.</p></header>
        <div className="section-dial showcase-dial" data-dial="">
            <div className="dial-arc" aria-hidden="true"><div className="dial-rim"></div><div className="dial-ticks"></div></div>
            <div className="dial-bar">
              <ol className="dial-tabs" aria-label="Выбор дома"><li><button type="button" className="dial-tab" data-showcase-house="patio" aria-controls="showcase-stage" aria-pressed="false"><span>Патио</span></button></li><li><button type="button" className="dial-tab" data-showcase-house="gallery" aria-controls="showcase-stage" aria-pressed="true"><span>Галерея</span></button></li><li><button type="button" className="dial-tab" data-showcase-house="slope" aria-controls="showcase-stage" aria-pressed="false"><span>Склон</span></button></li></ol>
            </div>
          </div>
        <div className="showcase-layout">
          <div className="showcase-stage-slot"><div className="showcase-stage" id="showcase-stage" aria-label="Интерактивная модель дома">
            <div className="showcase-canvas" data-showcase-canvas=""></div>
            <p className="showcase-status model-status" data-showcase-status="" role="status">Загружаем 3D-модель…</p>
            <div className="tour-heading" data-showcase-heading="" hidden><p>Интерьер</p><h3 id="showcase-tour-title" data-showcase-title="">Галерея</h3></div>
            <div className="tour-hud" hidden data-showcase-hud="">
            <div className="viewer-toolbar floor-controls" data-showcase-floors="" role="group" aria-label="Этаж" hidden>
              <button type="button" data-floor="0" aria-pressed="true" aria-label="1 этаж"><span>1<span className="floor-label"> этаж</span></span></button>
              <button type="button" data-floor="1" aria-pressed="false" aria-label="2 этаж"><span>2<span className="floor-label"> этаж</span></span></button>
            </div>
            <div className="viewer-toolbar tour-tools" data-showcase-reset="" hidden>
              <details className="tour-menu tour-sights" data-showcase-sights="" hidden>
                <summary title="Точки обзора"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2 0a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"/></svg><span className="visually-hidden">Точки обзора</span></summary>
                <div className="tour-popover tour-spots" data-showcase-viewpoints=""></div>
              </details>
              <details className="tour-menu" data-showcase-help="" hidden>
                <summary title="Управление"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.1 9a3 3 0 1 1 4.7 2.5c-1.1.7-1.8 1.1-1.8 2.5m0 3h.01"/></svg><span className="visually-hidden">Управление</span></summary>
                <div className="tour-popover"><p className="tour-keyboard">WASD или стрелки — движение. Перетащите, чтобы осмотреться.</p><p className="tour-keyboard">Наведите указатель на предмет или поместите его в центр и нажмите Enter.</p><p className="tour-touch">Стрелки на экране — движение. Проведите пальцем, чтобы осмотреться. Коснитесь предмета, чтобы открыть карточку.</p></div>
              </details>
            </div>
            </div>
            <button type="button" className="tour-exterior" data-showcase-exit="" hidden><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6"/></svg>Смотреть экстерьер</button>
            <div className="walk-controls" data-showcase-walk="" role="group" aria-label="Движение камеры" hidden>
              <button type="button" data-walk="forward" aria-label="Вперёд"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button>
              <button type="button" data-walk="left" aria-label="Влево"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
              <button type="button" data-walk="back" aria-label="Назад"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v16m-7-7 7 7 7-7"/></svg></button>
              <button type="button" data-walk="right" aria-label="Вправо"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
            </div>
            <p className="instructions showcase-instructions" data-showcase-instructions="" hidden><span data-showcase-door-hint="" hidden>Нажмите на дверь, чтобы открыть её</span></p>
          </div>
          </div>
          <aside className="showcase-details" id="showcase-project-details" aria-label="Данные проекта">
            <div className="showcase-specs">
              <p className="showcase-code" data-showcase-code="">Проект К-318</p>
              <h3 data-showcase-name="">Галерея</h3>
              <dl>
                <div><dt>Площадь</dt><dd data-showcase-area="">141 м²</dd></div>
                <div><dt>Этажей</dt><dd data-showcase-levels="">2</dd></div>
                <div><dt>Материал</dt><dd data-showcase-material="">Кирпич, дерево</dd></div>
              </dl>
            </div>
            <p data-showcase-description="">Верхняя терраса и задний двор с бассейном.</p>
            <button type="button" className="action primary showcase-tour" data-showcase-tour="" aria-haspopup="dialog" disabled>Смотреть интерьер</button>

          </aside>
        </div>
        <p className="showcase-exterior-hint" data-showcase-hint=""><span className="hint-desktop">Перетащите для вращения. Нажмите на дом, чтобы войти.</span><span className="hint-touch">Смахните вбок для вращения. Коснитесь дома, чтобы войти.</span></p>
      </div>
    </section>
  );
}
