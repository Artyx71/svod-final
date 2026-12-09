export default function Catalog() {
  return (
    <section className="site-catalog site-section" id="catalog" aria-labelledby="catalog-title">
      <div className="site-width">
        <p className="site-kicker">Каталог проектов</p>
        <h2 id="catalog-title">Архитектура для жизни</h2>
        <p className="section-lead">Выберите дом, чтобы начать экскурсию.</p>
      </div>
      <div className="catalog-deck">
        <div className="site-ticker" aria-hidden="true">Архитектура / Пространство / Дом / Архитектура</div>
        <div className="site-width catalog-grid" id="catalog-models">
          <button type="button" className="catalog-house" data-project="modern" data-model="5" aria-haspopup="dialog">
            <span className="catalog-visual" aria-hidden="true"><span className="model-status">Загружаем 3D…</span></span>
            <strong>Модерн</strong><span className="catalog-facts">165 м² · 2 этажа</span>
          </button>
          <button type="button" className="catalog-house" data-project="chalet" data-model="7" aria-haspopup="dialog">
            <span className="catalog-visual" aria-hidden="true"><span className="model-status">Загружаем 3D…</span></span>
            <strong>Шале</strong><span className="catalog-facts">220 м² · 2 этажа</span>
          </button>
          <button type="button" className="catalog-house" data-project="minimal" data-model="9" aria-haspopup="dialog">
            <span className="catalog-visual" aria-hidden="true"><span className="model-status">Загружаем 3D…</span></span>
            <strong>Минимализм</strong><span className="catalog-facts">180 м² · 2 этажа</span>
          </button>
        </div>
      </div>
      <p className="site-width catalog-note">Примеры концепций. Характеристики демонстрационные.</p>
    </section>
  );
}
