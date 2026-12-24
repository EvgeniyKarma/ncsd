const all = selector => [...document.querySelectorAll(selector)];
const one = selector => document.querySelector(selector);

// Reuse the two simultaneous arrow tracks of the first screen.
for (const button of all('.cta[data-action]')) {
  for (const arrow of all('.hero__action .cta__icon')) {
    const copy = arrow.cloneNode(true);
    if (button.matches(':is(.banner,.blog,.pressure) .cta--light')) copy.querySelector('img').src = './assets/arrow-dark.svg';
    button.append(copy);
  }
}

// Line masks follow the art-directed breaks at each viewport size.
function responsiveLines(selector, media, key) {
  const query = matchMedia(media);
  for (const element of all(selector)) {
    const original = [...element.childNodes];
    const words = element.textContent.trim().split(/\s+/);
    function makeLines(positions) {
      const breaks = positions.split(' ').map(Number);
      const lines = [];
      let row = 0;
      let start = 0;
      for (const end of [...breaks, words.length]) {
        const mask = element.firstElementChild.cloneNode(false);
        mask.style.setProperty('--row', row++);
        mask.appendChild(document.createElement('span')).textContent = words.slice(start, end).join(' ');
        if (start) lines.push(' ');
        lines.push(mask);
        start = end;
      }
      return lines;
    }
    const lines = makeLines(element.dataset[key]);
    const mobile = element.dataset.mobileBreaks && matchMedia('(width < 768px)');
    const mobileLines = mobile && makeLines(element.dataset.mobileBreaks);
    const desktop = element.dataset.desktopBreaks && matchMedia('(1025px <= width < 1680px)');
    const desktopLines = desktop && makeLines(element.dataset.desktopBreaks);
    const layout = () => {
      const compactLines = mobile?.matches ? mobileLines : lines;
      const wideLines = desktop?.matches ? desktopLines : original;
      element.replaceChildren(...(query.matches ? compactLines : wideLines));
    };
    mobile?.addEventListener('change', layout);
    query.addEventListener('change', layout);
    desktop?.addEventListener('change', layout);
    if (query.matches || desktop?.matches) layout();
  }
}
responsiveLines('[data-compact-breaks]', '(width < 1025px)', 'compactBreaks');
responsiveLines('[data-tablet-breaks]', '(768px <= width < 1025px)', 'tabletBreaks');

function initQuestions(motion) {
  const section = one('.pressure');
  const questionArea = one('.questions');
  const questions = all('.questions p');
  const progress = one('.progress');
  const consultation = one('#consult-dialog');
  const timer = progress.firstElementChild.animate(
    [{ transform:'scaleX(0)' }, { transform:'scaleX(1)' }],
    { duration:3000, fill:'both' }
  );
  timer.pause();
  let index = 0;
  let visible = false;
  let paused = motion.matches;
  let hovering = false;

  function syncTimer() {
    progress.setAttribute('aria-label', paused ? 'Включить смену ситуаций' : 'Приостановить смену ситуаций');
    if (visible && !paused && !hovering && !consultation.open && !document.hidden) timer.play();
    else timer.pause();
  }

  function change(direction) {
    const previous = questions[index];
    index = (index + direction + questions.length) % questions.length;
    const current = questions[index];
    const animateExit = !motion.matches && visible &&
      previous.getAnimations({subtree:true}).every(animation => animation.playState === 'finished');
    for (const question of questions) {
      const exiting = animateExit && question === previous;
      question.classList.toggle('leaving', exiting);
      question.hidden = question !== current && !exiting;
      question.setAttribute('aria-hidden', question !== current);
    }
    if (animateExit) {
      const exit = previous.getAnimations({subtree:true});
      Promise.allSettled(exit.map(animation => animation.finished)).then(() => {
        if (previous.classList.contains('leaving')) previous.hidden = true;
      });
    }
    timer.currentTime = 0;
    syncTimer();
  }

  // The progress bar is the clock for the current question.
  timer.onfinish = () => change(1);
  section.querySelector('.cta').addEventListener('click', () => timer.pause());
  consultation.addEventListener('close', syncTimer);
  questionArea.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovering = true; syncTimer(); }
  });
  questionArea.addEventListener('pointerleave', () => { hovering = false; syncTimer(); });
  progress.onclick = () => { paused = !paused; syncTimer(); };
  section.addEventListener('keydown', event => {
    if (event.target !== progress || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    change(event.key === 'ArrowRight' ? 1 : -1);
  });
  // Reveal once. Leaving the viewport pauses the clock, never the text mid-transition.
  const entrance = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    section.classList.add('revealed');
    entrance.disconnect();
  });
  entrance.observe(one('.pressure__copy'));
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .6;
    syncTimer();
  }, {threshold:.6}).observe(questionArea);
  document.addEventListener('visibilitychange', syncTimer);
  motion.addEventListener('change', () => { paused = motion.matches; syncTimer(); });
  section.classList.add('ready');
}

const catalog = one('.catalog');
const slots = all('.service-slot');
const serviceCards = all('.service');
const servicePhotos = all('.service__photo');
const nativePan = CSS.supports('(animation-timeline:scroll(root)) and (view-timeline-name:--card-pan) and (animation-range:cover 0% cover 50%)');

const serviceMotion = matchMedia('(min-width: 1025px) and (prefers-reduced-motion: no-preference) and (max-aspect-ratio: 20/7)');

// Center a desktop service when its title is selected.
for (const slot of slots) {
  slot.querySelector('h3 a').addEventListener('click', event => {
    if (!serviceMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const center = (innerHeight - slot.querySelector('.service').getBoundingClientRect().height) / 2;
    window.scrollTo({
      top:scrollY + slot.getBoundingClientRect().top - center,
      behavior:'smooth'
    });
  });
}

// Fallback for browsers without scroll-driven animations.
function updateServices() {
  if (reducedMotion.matches) return;
  const bounds = catalog.getBoundingClientRect();
  if (bounds.top > innerHeight || bounds.bottom < 0) return;
  const compact = innerWidth < 1025;
  const photoTravel = innerWidth < 768 ? .0432 : .1008;
  const targets = compact ? servicePhotos : serviceCards;
  const rects = targets.map(target => target.getBoundingClientRect());
  rects.forEach(({top, height}, i) => {
    if (top > innerHeight || top < -height) return;
    const distance = Math.max(0, top - (innerHeight - height) / 2);
    const shift = compact ? height * photoTravel * distance * 2 / (innerHeight + height)
      : Math.min(height * .12, distance * .09);
    serviceCards[i].style.setProperty('--parallax', -shift + 'px');
  });
}

const banners = all('.banner').map(section => ({section, photo:section.querySelector('.banner__photo')}));
function revealOnce(entries, observer) {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    target.classList.add('revealed');
    observer.unobserve(target);
  }
}

const revealObserver = new IntersectionObserver(revealOnce, {threshold:.15});
for (const target of all('.steps__art, .folder-track, .director, .reviews__window, .articles article')) {
  target.classList.add('ready');
  revealObserver.observe(target);
}

// Keep the service description on its original cue as the heading starts earlier.
const serviceHeading = one('.services h2');
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  serviceHeading.classList.add('show-description');
  observer.disconnect();
}, {threshold:.15}).observe(serviceHeading);

const headings = all('.services h2, .banner h2, #steps-title, .statement h2, .director blockquote, #reviews-title, #blog-title, #faq-title');
const phoneHeadings = matchMedia('(width < 768px)');
let headingObserver;
function observeHeadings() {
  headingObserver?.disconnect();
  const lead = phoneHeadings.matches ? 80 : 120;
  headingObserver = new IntersectionObserver(revealOnce, {rootMargin:`0px 0px ${lead}px 0px`});
  for (const heading of headings) {
    if (heading.classList.contains('revealed')) continue;
    heading.classList.add('ready');
    headingObserver.observe(heading);
  }
}
observeHeadings();
phoneHeadings.addEventListener('change', observeHeadings);

function updateBannerPhotos() {
  for (const banner of banners) {
    const {top, height} = banner.section.getBoundingClientRect();
    if (top > innerHeight || top < -height) continue;
    // On phones, the Online banner is sized to the small viewport.
    const fixedHeight = banner.section.matches('.online') && innerWidth < 768;
    const distance = fixedHeight ? -top : (innerHeight - height) / 2 - top;
    const limit = height * .18;
    const shift = reducedMotion.matches ? 0 : Math.max(-limit, Math.min(limit, distance * .08));
    if (banner.lastShift === shift) continue;
    banner.photo.style.transform = shift ? `translate3d(0, ${shift}px, 0)` : '';
    banner.lastShift = shift;
  }
}

const compactSteps = matchMedia('(width < 1025px)');
const stepTrack = one('.steps__track');
const stepStage = one('.steps__stage');
const steps = all('.steps li');
one('.steps').classList.add('ready');
const scene = one('.hero__scene');
const hero = one('.hero');
const family = one('.hero__family');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
initQuestions(reducedMotion);

const smallDesktop = matchMedia('(1025px <= width < 1680px)');
function initReviews() {
  const track = one('.reviews__track');
  const cards = all('.review');
  const scale = one('.reviews__scale');
  const prev = one('.reviews .prev');
  const next = one('.reviews .next');
  const compact = matchMedia('(width < 1025px)');
  const phone = matchMedia('(width < 768px)');
  let visible;
  let last;
  let activeVideo;
  let index = 0;

  function showSlide(position) {
    index = Math.max(0, Math.min(position, last));
    const focused = document.activeElement;
    const transferFocus = focused === prev || focused === next;
    prev.disabled = index === 0;
    next.disabled = index === last;
    if (transferFocus && focused.disabled) {
      (focused === prev ? next : prev).focus({preventScroll:true});
    }
    track.style.setProperty('--slide', index);
    // Start with one segment filled, as on the mockup.
    const progress = (1 + (cards.length - 1) * index / last) / cards.length;
    scale.style.setProperty('--progress', progress);
    scale.setAttribute('aria-valuenow', index + 1);
    cards.forEach((card, i) => {
      card.querySelector('button').tabIndex = i >= index && i < index + visible ? 0 : -1;
    });
  }

  function closeVideo() {
    if (!activeVideo) return;
    const video = activeVideo;
    activeVideo = null;
    video.pause();
    video.currentTime = 0;
    video.hidden = true;
    const button = video.previousElementSibling;
    button.hidden = false;
    if (document.activeElement === video) button.focus({preventScroll:true});
  }

  for (const [i, card] of cards.entries()) {
    card.style.setProperty('--order', i);
    const button = card.querySelector('button');
    const video = card.querySelector('video');
    button.onclick = () => {
      closeVideo();
      if (i < index) showSlide(i);
      if (i >= index + visible) showSlide(i - visible + 1);
      activeVideo = video;
      button.hidden = true;
      video.hidden = false;
      video.focus({preventScroll:true});
      video.play().catch(() => {
        if (activeVideo === video) closeVideo();
      });
    };
    video.onended = closeVideo;
  }
  prev.onclick = () => { closeVideo(); showSlide(index - 1); };
  next.onclick = () => { closeVideo(); showSlide(index + 1); };
  function layout() {
    visible = phone.matches ? 1 : compact.matches ? 2 : 4;
    last = cards.length - visible;
    scale.setAttribute('aria-valuemax', last + 1);
    showSlide(activeVideo ? cards.indexOf(activeVideo.parentElement) : index);
  }
  compact.addEventListener('change', layout);
  phone.addEventListener('change', layout);
  layout();

  // Only handle horizontal swipes on covers, leaving native video controls alone.
  let start;
  track.addEventListener('touchstart', event => {
    start = compact.matches && event.touches.length === 1 && event.target.closest('button')
      ? event.touches[0] : null;
  }, {passive:true});
  track.addEventListener('touchcancel', () => { start = null; });
  track.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (event.cancelable) event.preventDefault();
    (dx < 0 ? next : prev).click();
  }, {passive:false});
}
initReviews();
const finalScene = one('.final__scene');
const finalSlot = one('.final__slot');
const finalForm = one('.final__form');


// Leave half the remaining viewport below the form so the sticky image
// releases exactly when the form is centered.
new ResizeObserver(([entry]) => {
  finalSlot.style.setProperty('--form-height', entry.borderBoxSize[0].blockSize + 'px');
  scheduleScroll();
}).observe(finalSlot);

const header = one('.header');
const footerStart = one('#contacts');
const footer = one('footer');
// Use the same masked roll as the header, including for social icons.
for (const link of all('footer a:not(.brand), footer button, .service-menu__panel a, .service__more, .about__more, .online__more, .reviews__more, .blog__more')) {
  const mask = document.createElement('span');
  const track = document.createElement('span');
  const copy = document.createElement('span');
  mask.className = 'nav__mask';
  track.className = 'nav__track';
  copy.className = 'nav__copy';
  copy.append(...link.childNodes);
  const duplicate = copy.cloneNode(true);
  duplicate.classList.add('nav__duplicate');
  duplicate.setAttribute('aria-hidden', 'true');
  track.append(copy, duplicate);
  mask.append(track);
  link.append(mask);
}
new ResizeObserver(([entry]) => {
  footer.style.setProperty('--footer-height', entry.borderBoxSize[0].blockSize + 'px');
}).observe(footer);
footer.addEventListener('focusin', event => {
  if (event.target.matches(':focus-visible') &&
      event.target.getBoundingClientRect().top < footerStart.getBoundingClientRect().top) {
    footerStart.scrollIntoView({behavior:'instant'});
  }
});

// Track distance from the last turning point, ignoring elastic overscroll.
const desktopHeader = matchMedia('(width >= 1025px)');
let lastY = 0;
let turningY = 0;
let goingDown = false;
desktopHeader.addEventListener('change', () => {
  lastY = turningY = scrollY;
  header.classList.remove('is-hidden');
  header.inert = false;
  scheduleScroll();
});

function updateHeader() {
  if (!desktopHeader.matches) return;
  const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  if (y !== lastY && (y > lastY) !== goingDown) {
    turningY = lastY;
    goingDown = y > lastY;
  }
  lastY = y;
  if (y <= 8) {
    turningY = y;
    header.classList.remove('is-hidden');
  } else if (Math.abs(y - turningY) >= 8) {
    header.classList.toggle('is-hidden', goingDown);
  }
}

function updateConsultation() {
  const {top, height} = finalSlot.getBoundingClientRect();
  const viewport = finalScene.clientHeight;
  // The sticky footer sits behind the CTA until its lower edge enters the viewport.
  if (desktopHeader.matches) {
    const footerVisible = Math.round(footerStart.getBoundingClientRect().top) < viewport;
    if (header.inert !== footerVisible) header.inert = footerVisible;
  }
  const travel = (viewport + height) / 2 - 100;
  const progress = Math.min(1, Math.max(0, (viewport - top - 100) / travel));
  if (finalScene.style.getPropertyValue('--progress') !== String(progress)) {
    finalScene.style.setProperty('--progress', progress);
  }
}

let frame;
let previousOffset;

function updateLegacyPan() {
  const travel = Math.min(scene.clientHeight, Math.max(0, -hero.getBoundingClientRect().top));
  const offset = reducedMotion.matches ? 0 : -0.1 * travel;
  if (offset !== previousOffset) {
    family.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : '';
    previousOffset = offset;
  }
  updateServices();
}

function updateScroll() {
  frame = null;
  if (!nativePan) updateLegacyPan();
  updateHeader();
  updateConsultation();
  updateBannerPhotos();
  highlightStage();
}

function highlightStage() {
  if (compactSteps.matches || reducedMotion.matches) return;
  const {top, height} = stepTrack.getBoundingClientRect();
  const stageHeight = stepStage.getBoundingClientRect().height;
  const interval = (height - stageHeight) / (steps.length - 1);
  const progress = Math.min(steps.length - 1, ((innerHeight - stageHeight) / 2 - top) / interval);

  // Fade out before the next side enters. Hold the final step as the sticky stage releases.
  steps.forEach((step, i) => {
    const distance = i - progress;
    const amount = Math.max(0, Math.min(1, (.5 - Math.abs(distance)) / .35));
    const opacity = amount * amount * (3 - 2 * amount);
    // The last step follows the page into the center at the same speed as the exit.
    const shift = i === steps.length - 1
      ? Math.min(.5, distance) * interval + 'px'
      : Math.sign(distance) * (1 - opacity) * 7 + 'rem';
    if (step.style.getPropertyValue('--visibility') === String(opacity) &&
        step.style.getPropertyValue('--shift') === shift) return;
    step.style.setProperty('--visibility', opacity);
    step.style.setProperty('--shift', shift);
    step.classList.toggle('current', opacity > 0);
  });
}

function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', scheduleScroll, {passive:true});
window.addEventListener('resize', scheduleScroll);
reducedMotion.addEventListener('change', scheduleScroll);
document.fonts.ready.then(scheduleScroll);
updateScroll();

const faqButtons = all('.faq .answer button');
for (const button of faqButtons) {
  button.onclick = () => {
    const expand = button.getAttribute('aria-expanded') !== 'true';
    for (const item of faqButtons) {
      item.setAttribute('aria-expanded', item === button && expand);
    }
  };
}

// Native dialogs restore focus to the opener, or the menu toggle on mobile.
for (const modal of all('.site-dialog')) {
  modal.addEventListener('close', () => {
    const active = document.activeElement;
    if (active.matches(`button[aria-controls="${modal.id}"], .menu-toggle`)) active.blur();
  });
}

const dialog = one('#consult-dialog');
const thanks = dialog.querySelector('.thanks');
const modalForm = finalForm.cloneNode(true);
modalForm.classList.remove('final__form');
modalForm.querySelector('h2').id = 'modal-heading';
modalForm.setAttribute('aria-labelledby', 'modal-heading');
dialog.append(modalForm);

// Only the inline consultation uses alternate copy in the 1440 layout.
const finalCopy = finalForm.querySelector('p');
const defaultCopy = finalCopy.textContent;
function updateFinalCopy() {
  finalCopy.textContent = smallDesktop.matches
    ? 'Консультация ни к чему не обязывает. Вы узнаете, какие способы решения вопроса с долгами вам подходят, даже если решите не работать с нами.'
    : defaultCopy;
}
smallDesktop.addEventListener('change', updateFinalCopy);
updateFinalCopy();

function animateSuccess(panel, startHeight) {
  panel.animate(
    [{height:startHeight + 'px'}, {height:panel.getBoundingClientRect().height + 'px'}],
    {duration:220, easing:'ease-in-out'}
  );
}

function showFinalSuccess() {
  const panel = thanks.cloneNode(true);
  panel.hidden = false;
  const heading = panel.querySelector('h2');
  heading.id = 'consult-title';
  heading.tabIndex = -1;
  panel.querySelector('button').remove();

  // Keep the sticky scene and footer in place while the shorter card centers.
  const height = finalSlot.getBoundingClientRect().height;
  finalSlot.style.minHeight = 'min(' + height / document.documentElement.clientWidth * 100 + 'vw, 100svh)';
  finalForm.replaceWith(panel);
  if (!reducedMotion.matches) animateSuccess(panel, height);
  heading.focus({preventScroll:true});
}

function showConsultation(success) {
  const resize = success && dialog.open && !reducedMotion.matches;
  const startHeight = resize ? modalForm.getBoundingClientRect().height : 0;
  modalForm.hidden = success;
  thanks.hidden = !success;
  dialog.setAttribute('aria-labelledby', success ? 'thanks-title' : 'modal-heading');
  if (!dialog.open) dialog.showModal();
  if (resize) animateSuccess(thanks, startHeight);
  dialog.scrollTop = 0;
  const focusTarget = success ? thanks.querySelector('button') : dialog;
  focusTarget.focus({preventScroll:true});
}

for (const trigger of all('[aria-controls="consult-dialog"]')) {
  trigger.addEventListener('click', () => showConsultation(false));
}
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('button[type="button"]')) dialog.close();
});

function maskPhone(input) {
  const digits = value => value.replace(/\D/g, '');
  const mask = '+7 (___) ___-__-__';

  // Let native deletion skip punctuation so Backspace and Delete always reach a digit.
  input.addEventListener('beforeinput', event => {
    const {value, selectionStart:start, selectionEnd:end} = input;
    if (event.inputType.startsWith('insert') && event.data && !digits(event.data)) {
      event.preventDefault();
      return;
    }
    if (!value || start !== end) return;
    if (event.inputType === 'deleteContentBackward') {
      let left = start;
      while (left && !/\d/.test(value[left - 1])) left--;
      if (left > 2) input.setSelectionRange(left - 1, start);
      else if (value === '+7') input.select();
      else event.preventDefault();
    } else if (event.inputType === 'deleteContentForward') {
      let right = Math.max(start, 2);
      while (right < value.length && !/\d/.test(value[right])) right++;
      if (right < value.length) input.setSelectionRange(Math.max(start, 2), right + 1);
      else if (value === '+7') input.select();
    } else if (event.inputType.startsWith('insert')) {
      if (value.length === mask.length) event.preventDefault();
      else if (start < 2) input.setSelectionRange(2, 2);
    }
  });

  // Rebuild from digits for typing, paste and autofill. Keep the caret at the same digit.
  input.addEventListener('input', () => {
    const raw = digits(input.value);
    const prefix = /^[78]/.test(raw) ? 1 : 0;
    const national = raw.slice(prefix, prefix + 10);
    const before = digits(input.value.slice(0, input.selectionStart)).length - prefix;
    let formatted = raw ? '+7' : '';
    let caret = formatted.length;
    for (let i = 0; i < national.length; i++) {
      const slot = mask.indexOf('_', formatted.length);
      formatted += mask.slice(formatted.length, slot);
      formatted += national[i];
      if (i < before) caret = formatted.length;
    }
    input.value = formatted;
    input.setSelectionRange(caret, caret);
  });
}

// Demo only. No contact details leave the page.
function initContactForm(form, onSuccess) {
  maskPhone(form.querySelector('input[type=tel]'));
  const fields = [...form.querySelectorAll('input')];
  function validate(input) {
    const error = input.closest('.field, .consent').querySelector('.error');
    let valid = input.value.trim().length > 0;
    if (input.type === 'checkbox') valid = input.checked;
    if (input.type === 'tel') {
      valid = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(input.value);
    }
    input.setAttribute('aria-invalid', String(!valid));
    error.setAttribute('aria-hidden', String(valid));
    if (valid) input.removeAttribute('aria-describedby');
    else input.setAttribute('aria-describedby', error.id);
    return valid;
  }
  fields.forEach((input, index) => {
    const error = input.closest('.field, .consent').querySelector('.error');
    error.id = form.getAttribute('aria-labelledby') + '-error-' + index;
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validate(input);
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const invalid = fields.filter(input => !validate(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    form.reset();
    onSuccess();
  });
}

initContactForm(finalForm, showFinalSuccess);
initContactForm(modalForm, () => showConsultation(true));

function initQuiz() {
  const quiz = one('#quiz-dialog');
  const survey = quiz.querySelector('.survey');
  const steps = [...survey.querySelectorAll('.survey__step')];
  const actions = survey.querySelector('.survey__actions');
  const error = actions.querySelector('.survey__error');
  const back = actions.querySelector('.survey__back');
  const next = actions.querySelector('.survey__next');
  const result = quiz.querySelector('.thanks');
  const last = steps.length - 1;
  let index = 0;

  // Keep the contact fields mounted so back/forward navigation preserves edits.
  const form = modalForm.cloneNode(true);
  form.hidden = false;
  form.classList.add('survey__form');
  form.setAttribute('aria-labelledby', 'question-5');
  form.querySelector('h2').remove();
  form.querySelector('p').remove();
  form.querySelector('button').remove();
  const submit = next.cloneNode(true);
  submit.type = 'submit';
  const mobile = matchMedia('(width < 768px)');
  function updateSubmitLabel() {
    submit.querySelector('span').textContent = mobile.matches ? 'Обсудить мою ситуацию' : 'Получить консультацию';
  }
  updateSubmitLabel();
  mobile.addEventListener('change', updateSubmitLabel);
  const footer = document.createElement('div');
  footer.className = 'survey__actions';
  footer.append(form.querySelector('.consent'), submit);
  form.append(footer);
  steps[last].append(form);

  for (const group of survey.querySelectorAll('.survey__choices')) {
    group.addEventListener('change', event => {
      error.hidden = true;
      const choice = event.target;
      if (!choice.checked) return;
      for (const other of group.querySelectorAll('input:checked')) {
        if (other !== choice && (choice.hasAttribute('data-exclusive') || other.hasAttribute('data-exclusive'))) {
          other.checked = false;
        }
      }
    });
  }

  function showStep(n) {
    index = n;
    steps.forEach((step, i) => { step.hidden = i !== index; });
    error.hidden = true;
    actions.hidden = index === last;
    back.hidden = index === 0;
    if (index === last) submit.before(back);
    else next.before(back);
    quiz.setAttribute('aria-labelledby', 'question-' + (index + 1));
    quiz.scrollTop = 0;
    quiz.focus({preventScroll:true});
  }

  next.addEventListener('click', () => {
    if (!steps[index].querySelector('input:checked')) {
      error.hidden = false;
      steps[index].querySelector('input').focus({preventScroll:true});
      actions.scrollIntoView({block:'nearest'});
      return;
    }
    showStep(index + 1);
  });
  back.addEventListener('click', () => showStep(index - 1));

  initContactForm(form, () => {
    const start = survey.getBoundingClientRect();
    survey.hidden = true;
    result.hidden = false;
    quiz.setAttribute('aria-labelledby', 'quiz-thanks');
    quiz.scrollTop = 0;
    result.querySelector('button').focus({preventScroll:true});
    if (!reducedMotion.matches) {
      const end = result.getBoundingClientRect();
      result.animate([
        {width:start.width + 'px', height:start.height + 'px'},
        {width:end.width + 'px', height:end.height + 'px'}
      ], {duration:250, easing:'ease-in-out'});
    }
    survey.querySelectorAll('.survey__choices input').forEach(input => { input.checked = false; });
    index = 0;
  });

  one('[data-action="quiz"]').addEventListener('click', () => {
    survey.hidden = false;
    result.hidden = true;
    quiz.showModal();
    showStep(index);
  });
  quiz.addEventListener('click', event => {
    if (event.target === quiz || event.target.closest('.consult-close, .thanks button')) quiz.close();
  });
}
initQuiz();
