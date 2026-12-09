export default function Reviews() {
  return (
    <section className="site-reviews site-section site-width" id="reviews" aria-labelledby="reviews-title">
      <p className="site-kicker">Отзывы</p>
      <h2 id="reviews-title">Нам доверяют</h2>
      <p className="section-lead">Примеры отзывов для демонстрации макета</p>
      <div className="review-grid">
        <figure><blockquote>Для нас было важно понимать, что происходит на каждом этапе. Команда помогла с проектом и держала в курсе строительства.</blockquote><figcaption><strong>Александр и Мария</strong><span>Частные заказчики</span></figcaption></figure>
        <figure><blockquote>Оценили внимание к деталям и спокойный подход к работе. Все решения по материалам обсуждали заранее.</blockquote><figcaption><strong>Дмитрий</strong><span>Владелец частного дома</span></figcaption></figure>
        <figure><blockquote>Удобно работать с командой, которая понимает архитектурный замысел и внимательно относится к проектной документации.</blockquote><figcaption><strong>Архитектурное бюро</strong><span>Партнёр · пример</span></figcaption></figure>
      </div>
    </section>
  );
}
