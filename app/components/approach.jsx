export default function Approach() {
  return (
    <section className="site-approach" id="about" aria-labelledby="approach-title" data-approach="">
      <div className="approach-pin">
        <div className="approach-cover">
          <div className="site-width approach-front">
            <div className="approach-heading"><p className="site-kicker">СВОД / Архитектура</p><h2 id="approach-title">Архитектура для жизни</h2></div>
          </div>
        </div>
        <div className="approach-reveal" id="approach-story">
          <div className="site-width approach-copy">
            <p className="site-kicker">СВОД / Наш подход</p>
            <div><h3>Дом начинается с идеи.<br />Мы превращаем её в пространство для жизни.</h3>
            <p>От архитектуры и инженерии до строительства и отделки. Всё в одной системе.</p>
            </div>
          </div>
        </div>
        <div className="approach-building" aria-hidden="true">
          <img src="/site-assets/approach-extended.webp" width="1536" height="1024" alt="" fetchPriority="low" decoding="async" />
        </div>
      </div>
    </section>
  );
}
