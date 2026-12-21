{
  const compact = matchMedia('(width < 1025px)');
  const toggle = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('main-navigation');
  const backdrop = document.querySelector('header');
  const background = document.querySelectorAll('main, footer');
  let activeMenu;
  let closeTimer;

  function showMenu(menu) {
    clearTimeout(closeTimer);
    if (activeMenu === menu) return;
    if (activeMenu) {
      activeMenu.querySelector('button').setAttribute('aria-expanded', 'false');
      activeMenu.querySelector('.service-menu__panel').inert = true;
    }
    activeMenu = menu;
    if (menu) {
      menu.querySelector('button').setAttribute('aria-expanded', 'true');
      menu.querySelector('.service-menu__panel').inert = false;
    }
  }

  function setOpen(open) {
    showMenu(null);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstElementChild.textContent = open ? 'Закрыть' : 'Меню';
    navigation.inert = compact.matches && !open;
    background.forEach(section => { section.inert = open; });
    navigation.scrollTop = 0;
  }

  toggle.addEventListener('click', () => setOpen(navigation.inert));
  compact.addEventListener('change', () => setOpen(false));
  setOpen(false);

  for (const menu of navigation.querySelectorAll('.service-menu')) {
    const trigger = menu.querySelector('button');
    const panel = menu.querySelector('.service-menu__panel');
    panel.inert = true;
    trigger.addEventListener('pointerenter', event => {
      if (!compact.matches && event.pointerType === 'mouse') showMenu(menu);
    });
    trigger.addEventListener('click', event => {
      const hover = !compact.matches && event.pointerType === 'mouse';
      showMenu(hover || activeMenu !== menu ? menu : null);
    });
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      showMenu(menu);
      panel.querySelector('a').focus();
    });
    panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    menu.addEventListener('pointerleave', event => {
      if (!compact.matches && event.pointerType === 'mouse' && activeMenu === menu) {
        closeTimer = setTimeout(() => showMenu(null), 150);
      }
    });
    menu.addEventListener('focusout', event => {
      if (!compact.matches && activeMenu === menu && !menu.contains(event.relatedTarget)) showMenu(null);
    });
  }

  // Close before opening the contact dialog so focus returns to the menu toggle.
  navigation.addEventListener('click', event => {
    if (!event.target.closest('a[href], .cta')) return;
    if (compact.matches) {
      setOpen(false);
      toggle.focus({preventScroll:true});
    } else showMenu(null);
  }, true);
  backdrop.addEventListener('click', event => {
    if (compact.matches && event.target === backdrop) setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!compact.matches && activeMenu && !activeMenu.contains(event.target)) showMenu(null);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (compact.matches && !navigation.inert) {
      setOpen(false);
      toggle.focus({preventScroll:true});
    } else if (activeMenu) {
      if (activeMenu.contains(document.activeElement)) activeMenu.querySelector('button').focus();
      showMenu(null);
    }
  });
  window.addEventListener('scroll', () => {
    if (!compact.matches && activeMenu) showMenu(null);
  }, {passive:true});
}
