export default function CatalogDialog() {
  return (
    <dialog data-lenis-prevent="" className="site-dialog model-dialog" id="model-dialog" aria-labelledby="model-name">
      <header className="model-dialog-header">
        <div><p className="site-kicker" id="model-type">Сценарий</p><h2 id="model-name"></h2></div>
        <button className="dialog-close model-close" type="button" id="model-close" aria-label="Закрыть просмотр" autoFocus><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
      </header>
        <section id="stage" className="stage" aria-label="Интерактивный просмотр 3D-модели" aria-busy="true">
          <div id="canvas-host"></div>
          <p id="status" className="model-status" role="status">Загружаю модель…</p>
          <div className="tour-hud">
          <div id="floor-controls" className="viewer-toolbar floor-controls" role="group" aria-label="Этаж" hidden>
            <button type="button" data-floor="0" aria-pressed="true" aria-label="1 этаж"><span>1<span className="floor-label"> этаж</span></span></button>
            <button type="button" data-floor="1" aria-pressed="false" aria-label="2 этаж"><span>2<span className="floor-label"> этаж</span></span></button>
          </div>
          <div className="viewer-toolbar tour-tools">
            <button type="button" id="rotate" aria-pressed="false" disabled>Автовращение</button>
            <button type="button" id="reset" aria-label="Сбросить вид" title="Сбросить вид" disabled><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6m-3-6V5m0 7h7"/></svg></button>
            <details className="tour-menu tour-sights" id="catalog-sights" hidden>
              <summary title="Точки обзора"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2 0a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"/></svg><span className="visually-hidden">Точки обзора</span></summary>
              <div className="tour-popover tour-spots" id="catalog-viewpoints"></div>
            </details>
            <details className="tour-menu" id="catalog-help" hidden>
              <summary title="Управление"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.1 9a3 3 0 1 1 4.7 2.5c-1.1.7-1.8 1.1-1.8 2.5m0 3h.01"/></svg><span className="visually-hidden">Управление</span></summary>
              <div className="tour-popover"><p className="tour-keyboard">WASD или стрелки — движение. Перетащите, чтобы осмотреться.</p><p className="tour-keyboard">Наведите указатель на предмет или поместите его в центр и нажмите Enter.</p><p className="tour-touch">Стрелки на экране — движение. Проведите пальцем, чтобы осмотреться. Коснитесь предмета, чтобы открыть карточку.</p></div>
            </details>
          </div>
          </div>
          <button type="button" className="tour-exterior" id="catalog-exit" hidden><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6"/></svg>Смотреть экстерьер</button>
          <div id="walk-controls" className="walk-controls" role="group" aria-label="Движение камеры" hidden>
            <button type="button" data-walk="forward" aria-label="Вперёд"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button>
            <button type="button" data-walk="left" aria-label="Влево"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
            <button type="button" data-walk="back" aria-label="Назад"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v16m-7-7 7 7 7-7"/></svg></button>
            <button type="button" data-walk="right" aria-label="Вправо"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
          </div>
          <p id="instructions" className="instructions">Перетащите для вращения · прокрутите для приближения</p>
          <aside id="product-card" className="product-card" tabIndex="-1" aria-labelledby="product-name" hidden>
            <div className="product-header">
              <p data-product-category=""></p>
            </div>
            <h2 id="product-name" data-product-name=""></h2>
            <img width="432" height="288" alt="" />
            <p className="product-description" data-product-description=""></p>
            <div className="product-price"><span>Ориентировочная цена</span><strong data-product-price=""></strong></div>
            <details className="product-details" data-product-details="">
              <summary>Характеристики</summary>
              <dl id="product-specs" className="product-specs">
                <div><dt>Размеры</dt><dd data-product-dimensions=""></dd></div>
                <div><dt>Материалы</dt><dd data-product-material=""></dd></div>
              </dl>
            </details>
            <a className="action primary product-cta" data-store-link="" role="link" aria-disabled="true" target="_blank" rel="noopener noreferrer">Посмотреть продукт</a>
          </aside>
        </section>
      <div className="model-dialog-footer">
        <p id="model-summary"></p>
        <button className="site-button" type="button" id="model-next"></button>
        <a className="site-button" id="download" href="/models/01-existing-project.glb" download hidden>Скачать GLB</a>
      </div>
    </dialog>
  );
}
