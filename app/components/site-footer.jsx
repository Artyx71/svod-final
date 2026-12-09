'use client';

import { useRef } from 'react';
import Privacy from './privacy';

export default function SiteFooter() {
  const privacy = useRef(null);
  return (
    <>
      <footer className="site-footer site-width" id="contacts">
        <div className="footer-main">
          <div>
            <a className="site-logo" href="#top" aria-label="СВОД, наверх"><img src="/site-assets/logo.svg" width="168" height="42" alt="" /></a>
            <p>Проектирование и строительство<br />частных домов</p>
          </div>
          <nav aria-label="Навигация в подвале">
            <h2>Навигация</h2>
            <a href="#services">Услуги</a>
            <a href="#catalog">Проекты</a>
            <a href="#already-built">Реализованные объекты</a>
            <a href="#reviews">Отзывы</a>
          </nav>
          <div>
            <h2>Контакты</h2>
            <p>Владикавказ · пример<br />Пн–Пт, 09:00–18:00 · пример</p>
            <button className="site-button" type="button" data-application="">Обсудить проект</button>
          </div>
        </div>
        <div className="footer-legal"><span>© СВОД · Демонстрационный сайт</span><button type="button" data-privacy="" onClick={() => privacy.current.showModal()}>Данные формы</button></div>
      </footer>
      <Privacy dialog={privacy} />
    </>
  );
}
