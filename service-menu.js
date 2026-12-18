{
  let activeMenu;
  let closeTimer;

  function showMenu(menu) {
    clearTimeout(closeTimer);
    if (activeMenu === menu) return;
    const previous = activeMenu;
    activeMenu = menu;
    if (previous) {
      previous.querySelector('button').setAttribute('aria-expanded', 'false');
      previous.querySelector('.service-menu__panel').inert = true;
    }
    if (menu) {
      menu.querySelector('button').setAttribute('aria-expanded', 'true');
      menu.querySelector('.service-menu__panel').inert = false;
    }
  }

  for (const menu of document.querySelectorAll('.service-menu')) {
    const trigger = menu.querySelector('button');
    const panel = menu.querySelector('.service-menu__panel');
    trigger.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showMenu(menu);
    });
    trigger.addEventListener('click', event => {
      showMenu(event.pointerType === 'mouse' || activeMenu !== menu ? menu : null);
    });
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      showMenu(menu);
      panel.querySelector('a').focus();
    });

    // Allow diagonal movement from the trigger to the far side of the grid.
    panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    menu.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse' && activeMenu === menu) {
        closeTimer = setTimeout(() => showMenu(null), 150);
      }
    });
    menu.addEventListener('focusout', event => {
      if (activeMenu === menu && !menu.contains(event.relatedTarget)) showMenu(null);
    });
    panel.addEventListener('click', event => {
      if (event.target.closest('a[href]')) showMenu(null);
    });
  }

  document.addEventListener('pointerdown', event => {
    if (activeMenu && !activeMenu.contains(event.target)) showMenu(null);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !activeMenu) return;
    if (activeMenu.contains(document.activeElement)) activeMenu.querySelector('button').focus();
    showMenu(null);
  });
  window.addEventListener('scroll', () => {
    if (activeMenu) showMenu(null);
  }, {passive:true});
}
