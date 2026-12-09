export default function Construction() {
  return (
    <section className="construction-story" id="house-construction" aria-labelledby="construction-title">
      <div className="construction-pin">
        <div className="construction-canvas">
          <h2 id="construction-title">Как рождается ваш дом</h2>
          <div className="construction-visual">
            <img className="construction-technical" data-arc="" src="/construction/arc.png" width="960" height="640" alt="" />
            <img className="construction-technical" data-arc="finish" src="/construction/arc-finish.png" width="960" height="640" alt="" />
            <img className="construction-technical" data-survey="" src="/construction/survey.png" width="960" height="640" alt="" />
            <img className="construction-technical" data-survey="build" src="/construction/survey-build.png" width="960" height="640" alt="" />
            <div className="construction-viewport" data-construction-view=""></div>
            <p className="construction-loading model-status" role="status" data-construction-status="">Загружаем 3D-модель…</p>
          </div>
          <div className="section-dial construction-dial" data-dial="" data-vertical="">
            <div className="dial-arc" aria-hidden="true"><div className="dial-rim"></div><div className="dial-ticks"></div></div>
            <div className="dial-bar">
              <ol className="dial-tabs construction-timeline" aria-label="Этапы строительства"><li><button type="button" className="dial-tab" aria-current="step"><span>Идея</span></button></li><li><button type="button" className="dial-tab"><span>Проект</span></button></li><li><button type="button" className="dial-tab"><span>Основание</span></button></li><li><button type="button" className="dial-tab"><span>Каркас</span></button></li><li><button type="button" className="dial-tab"><span>Фасад</span></button></li><li><button type="button" className="dial-tab"><span>Готовый дом</span></button></li></ol>
            </div>
          </div>
          <p className="construction-description" data-construction-description="">Определяем, каким должен быть дом и как он встанет на участке.</p>
          <div className="construction-caption">
            <button type="button" data-construction-next="">Следующий этап <span aria-hidden="true">↓</span></button>
            <span data-construction-done="" hidden>Ваш дом готов <span aria-hidden="true">✓</span></span>
            <a href="#already-built" data-construction-skip="">Пропустить этапы</a>
          </div>
          <p className="construction-gesture" data-construction-help="" hidden>
            <span className="construction-gesture-mouse">Перетащите для вращения</span>
            <span className="construction-gesture-touch">Смахните вбок для вращения</span>
            <span className="construction-scroll-hint"> · Прокрутите для смены этапа</span>
          </p>
        </div>
      </div>
    </section>
  );
}
