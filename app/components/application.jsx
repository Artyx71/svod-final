'use client';

import { useEffect, useRef, useState } from 'react';

const contact = { heading: 'Обсудим ваш проект', description: 'Оставьте контакты и укажите, на каком этапе ваш проект.', submit: 'Оставить заявку' };
const estimate = { heading: 'Рассчитаем стоимость дома', description: 'Оставьте контакты. Площадь дома и адрес участка можно добавить ниже.', submit: 'Запросить расчёт' };

export default function Application() {
  const dialog = useRef(null);
  const form = useRef(null);
  const heading = useRef(null);
  const notes = useRef(null);
  const opener = useRef(null);
  const closeTimer = useRef(null);
  const [content, setContent] = useState(contact);
  const [topic, setTopic] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    function open(event) {
      const trigger = event.target.closest('[data-application], [data-hero-open][href="#application"]');
      if (!trigger) return;
      event.preventDefault();
      if (dialog.current.open) return;
      document.dispatchEvent(new Event('svod:application-opening'));
      const fromHero = trigger.hasAttribute('data-hero-open');
      opener.current = trigger;
      form.current.reset();
      form.current.elements.phone.setCustomValidity('');
      notes.current.open = false;
      setError('');
      setSubmitted(false);
      setTopic(trigger.dataset.topic ?? '');
      setContent(fromHero || trigger.hasAttribute('data-estimate') ? estimate : contact);
      if (fromHero) form.current.elements.stage.value = 'project';
      dialog.current.showModal();
      heading.current.focus({ preventScroll: true });
    }
    document.addEventListener('click', open);
    return () => {
      clearTimeout(closeTimer.current);
      document.removeEventListener('click', open);
    };
  }, []);

  useEffect(() => {
    if (submitted) heading.current.focus({ preventScroll: true });
  }, [submitted]);

  function close() {
    if (dialog.current.hasAttribute('data-closing')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.current.close();
      return;
    }
    dialog.current.setAttribute('data-closing', '');
    closeTimer.current = setTimeout(() => dialog.current.close(), 210);
  }

  function reset() {
    clearTimeout(closeTimer.current);
    dialog.current.removeAttribute('data-closing');
    form.current.reset();
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }

  function showPhoneError(phone, message) {
    phone.setCustomValidity(message);
    setError(message);
  }

  function submit(event) {
    event.preventDefault();
    const phone = event.currentTarget.elements.phone;
    const digits = phone.value.replace(/\D/g, '');
    const validLength = digits.length === 10 || (digits.length === 11 && /^[78]/.test(digits));
    if (!validLength || !/^[+\d\s()\-\u2010-\u2015]+$/.test(phone.value.trim())) {
      showPhoneError(phone, 'Укажите 10 цифр или номер с кодом +7.');
      phone.focus({ preventScroll: true });
      return;
    }
    setSubmitted(true);
  }

  return (
    <dialog ref={dialog} onClose={reset}
      onCancel={event => { event.preventDefault(); close(); }}
      onAnimationEnd={event => { if (event.animationName === 'application-out') dialog.current.close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}
      data-lenis-prevent="" id="application" className="site-dialog application" aria-labelledby="application-title">
      <div className="application-content">
        <button className="dialog-close" type="button" onClick={close} aria-label="Закрыть форму"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        <div className="application-intro">
          <p className="site-kicker" id="application-topic" hidden={!topic || submitted}>{topic}</p>
          <h2 id="application-title" tabIndex="-1" ref={heading}>{submitted ? 'Заявка заполнена' : content.heading}</h2>
          <p className="application-lead" id="application-lead" hidden={submitted}>{content.description}</p>
        </div>
        <form ref={form} onSubmit={submit} hidden={submitted} aria-describedby="application-lead application-demo">
          <fieldset className="application-choices">
            <legend>На каком вы этапе? <span>Необязательно</span></legend>
            <div className="application-options">
              <label><input type="radio" name="stage" value="project" /><span>Есть проект</span></label>
              <label><input type="radio" name="stage" value="from-scratch" /><span>Строю с нуля</span></label>
              <label><input type="radio" name="stage" value="ready" /><span>Ищу готовый проект</span></label>
              <label><input type="radio" name="stage" value="exploring" /><span>Изучаю варианты</span></label>
            </div>
          </fieldset>
          <div className="application-fields">
            <label>Имя<input name="name" autoComplete="name" placeholder="Ваше имя" maxLength="100" required /></label>
            <div className="application-phone">
              <label>Телефон<input name="phone" type="tel" aria-invalid={error ? true : undefined}
                onInput={event => showPhoneError(event.currentTarget, '')}
                onInvalid={event => {
                  if (event.currentTarget.validity.valueMissing) showPhoneError(event.currentTarget, 'Укажите номер телефона.');
                }} autoComplete="tel" placeholder="+7 999 123-45-67" aria-describedby="application-phone-error" maxLength="22" required /></label>
              <p className="application-error" id="application-phone-error" aria-live="polite">{error}</p>
            </div>
          </div>
          <details className="application-notes" ref={notes}><summary>Добавить детали проекта</summary>
            <label>Детали проекта<textarea name="project" placeholder="Например, площадь дома или где расположен участок" rows="3" maxLength="1600"></textarea></label>
          </details>
          <div className="application-submit"><button className="site-button site-button-filled" type="submit">{content.submit}{' '}<svg className="ui-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6"/></svg></button>
            <small id="application-demo">Демонстрационная форма. Данные не отправляются.</small>
          </div>
        </form>
        <div className="application-result" hidden={!submitted}>
          <p>Форма заполнена. В демонстрационной версии заявки остаются на экране.</p>
          <button type="button" className="site-button" onClick={close}>Готово</button>
        </div>
      </div>
    </dialog>
  );
}
