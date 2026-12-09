export default function Privacy({ dialog }) {
  return (
    <dialog ref={dialog} onClick={event => { if (event.target === dialog.current) dialog.current.close(); }} data-lenis-prevent="" id="privacy" className="site-dialog application" aria-labelledby="privacy-title">
      <div className="application-content">
        <form method="dialog"><button className="dialog-close" type="submit" aria-label="Закрыть сведения">×</button></form>
        <h2 id="privacy-title">Данные формы</h2>
        <p>В этой версии сайта форма демонстрационная. Введённые данные не отправляются и очищаются при закрытии.</p>
      </div>
    </dialog>
  );
}
