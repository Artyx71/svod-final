'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const landingLabels = { plan: 'Обсудить проект', signature: 'Связаться', accent: 'Обсудить дом' };

export default function SiteHeader() {
  const [appearance, setAppearance] = useState({});
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const nav = useRef(null);
  const focusFirst = useRef(false);

  useEffect(() => {
    const variant = new URLSearchParams(location.search).get('header');
    const label = landingLabels[document.documentElement.dataset.landingHeader];
    setAppearance({ variant, label });
    if (variant !== 'menu') return;
    function closeOutside(event) {
      if (!nav.current.contains(event.target) && !menu.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('click', closeOutside);
    return () => document.removeEventListener('click', closeOutside);
  }, []);

  useLayoutEffect(() => {
    if (open && focusFirst.current) nav.current.querySelector('a').focus();
  }, [open]);

  function close(focus) {
    setOpen(false);
    if (focus) menu.current.focus({ preventScroll: true });
  }

  const { variant, label } = appearance;
  const hasMenu = variant === 'menu';
  return (
    <header className="site-header site-width" id="top" data-variant={hasMenu || variant === 'icons' ? variant : undefined}
      onKeyDown={event => { if (hasMenu && open && event.key === 'Escape') close(true); }}>
      <a className="site-logo" href="#start" aria-label="СВОД, главная" data-hero-back=""><img src="/site-assets/logo.svg" width="168" height="42" alt="" /></a>
      <nav className="site-nav" id="site-navigation" aria-label="Основная навигация" ref={nav} hidden={hasMenu && !open}
        onClick={event => { if (hasMenu && event.target.closest('a')) close(event.detail === 0); }}>
        <a href="#services"><svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V4h10M4 11h4m-4 5h4m10-9 3 3-8 8-4 1 1-4z"/></svg>Услуги</a>
        <a href="#catalog"><svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d="m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6"/></svg>Проекты</a>
        <a href="#about"><svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>О нас</a>
      </nav>
      <div className="header-actions">
        <button className="header-menu site-button" type="button" data-header-menu="" aria-expanded={open} aria-controls="site-navigation" hidden={!hasMenu} ref={menu}
          onClick={event => {
            focusFirst.current = event.detail === 0;
            setOpen(!open);
          }}><svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round"><path d="M4 8h16M4 16h16"/></svg>Меню</button>
        <button className="header-contact site-button" type="button" data-application="" aria-haspopup="dialog">
          <svg className="ui-icon header-message" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4zM8 9h8m-8 3h4"/></svg>
          <span className="header-contact-label">{label ?? <>Связаться<span> с нами</span></>}</span>
          <svg className="ui-icon header-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
        </button>
      </div>
    </header>
  );
}
