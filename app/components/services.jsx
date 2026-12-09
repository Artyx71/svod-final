'use client';

import { useEffect, useRef, useState } from 'react';

const services = [
  { id: 'design', title: 'Проектирование', description: 'От первой идеи до полного комплекта проектной документации.', specs: 'Архитектура · Конструктив', action: 'Обсудить проект' },
  { id: 'construction', title: 'Строительство', description: 'Возводим дом от фундамента до готовой коробки.', specs: 'Фундамент · Коробка и кровля', action: 'Рассчитать стоимость', estimate: true },
  { id: 'finish', title: 'Отделка', description: 'Инженерные системы, интерьер и финальные работы.', specs: 'Инженерия · Чистовая отделка', action: 'Обсудить отделку' },
];

export default function Services() {
  const [active, setActive] = useState('construction');
  const grid = useRef(null);
  const hoverTimer = useRef(null);

  useEffect(() => {
    function selectFromHash() {
      const match = services.find(({ id }) => location.hash === '#' + id);
      if (match) setActive(match.id);
    }
    selectFromHash();
    window.addEventListener('hashchange', selectFromHash);
    return () => {
      clearTimeout(hoverTimer.current);
      window.removeEventListener('hashchange', selectFromHash);
    };
  }, []);

  function preview(event, id) {
    if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)').matches) return;
    hoverTimer.current = setTimeout(() => {
      if (!grid.current.contains(document.activeElement)) setActive(id);
    }, 160);
  }

  return (
    <section className="site-services site-section" id="services" aria-labelledby="services-title">
      <div className="site-width">
        <p className="site-kicker">Услуги</p>
        <h2 id="services-title">От замысла до готового дома</h2>
        <p className="section-lead">Выберите услугу, чтобы узнать подробнее.</p>
      </div>
      <div className="service-deck">
        <div className="site-ticker service-ticker" aria-hidden="true"><div className="ticker-track" data-ticker=""><span>Проектируем / Строим / Создаём /&nbsp;</span><span>Проектируем / Строим / Создаём /&nbsp;</span><span>Проектируем / Строим / Создаём /&nbsp;</span></div></div>
        <div className="service-grid site-width" id="service-grid" data-service={active} ref={grid}>
          {services.map(({ id, title, description, specs, action, estimate }) => {
            const expanded = active === id;
            const image = `/site-assets/service-${id}-editorial`;
            return (
              <article className="service-item" id={id} key={id}
                onClick={event => { if (!event.target.closest('button, a')) setActive(id); }}
                onPointerEnter={event => preview(event, id)}
                onPointerLeave={() => clearTimeout(hoverTimer.current)}>
                <img src={image + '.webp'} srcSet={`${image}-small.webp 768w, ${image}.webp 1536w`} sizes="(max-width: 760px) 100vw, 65vw" width="1536" height="1024" alt="" loading="lazy" decoding="async" />
                <div className="service-copy">
                  <h3><button type="button" onClick={() => setActive(id)} data-service-select={id} aria-controls={'service-' + id} aria-expanded={expanded}>{title}</button></h3>
                  <div id={'service-' + id} className="service-detail" inert={!expanded} aria-hidden={expanded ? undefined : true}>
                    <p>{description}</p>
                    <p className="service-specs">{specs}</p>
                    <button className="site-button site-button-filled" type="button" data-application="" data-topic={title} data-estimate={estimate ? '' : undefined} aria-haspopup={estimate ? 'dialog' : undefined}>{action}</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
