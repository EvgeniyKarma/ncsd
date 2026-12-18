const all = selector => [...document.querySelectorAll(selector)];
const one = selector => document.querySelector(selector);

// Reuse the two simultaneous arrow tracks of the first screen.
for (const button of all('[data-action]')) {
  for (const arrow of all('.hero__action .cta__icon')) {
    const copy = arrow.cloneNode(true);
    if (button.matches('.banner .cta--light')) copy.querySelector('img').src = './assets/arrow-dark.svg';
    button.append(copy);
  }
}

function initQuestions(motion) {
  const section = one('.pressure');
  const questionArea = one('.questions');
  const questions = all('.questions p');
  const progress = one('.progress');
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
    if (visible && !paused && !hovering && !document.hidden) timer.play();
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

  // The fill itself is the clock, so a manual step also restarts the full interval.
  timer.onfinish = () => change(1);
  section.querySelector('.prev').onclick = () => change(-1);
  section.querySelector('.next').onclick = () => change(1);
  questionArea.addEventListener('mouseenter', () => { hovering = true; syncTimer(); });
  questionArea.addEventListener('mouseleave', () => { hovering = false; syncTimer(); });
  progress.onclick = () => { paused = !paused; syncTimer(); };
  section.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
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

const services = one('.services');
const serviceNav = one('.choices');
const tabs = all('.choices a');
const cards = all('.service');
services.classList.add('ready');
tabs.forEach((tab, i) => tab.style.setProperty('--row', i));

const serviceObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    services.classList.add(entry.target === serviceNav ? 'catalog-in' : 'heading-in');
    serviceObserver.unobserve(entry.target);
  }
}, {threshold:.05});
serviceObserver.observe(one('.services .pair'));
serviceObserver.observe(serviceNav);

// A single threshold drives both the reveal and the active link. Keep it
// inside the centered card even when the viewport is unusually tall.
let currentService = 0;
function highlightService() {
  const trigger = innerHeight / 2 + Math.min(innerHeight / 4, serviceNav.offsetHeight * .4);
  let index = -1;
  for (const card of cards) {
    if (card.getBoundingClientRect().top > trigger) break;
    index++;
  }
  if (index < 0) return;

  // Keep previously revealed cards visible on reverse scroll and anchor jumps.
  for (let i = index; i >= 0 && !cards[i].classList.contains('shown'); i--) {
    cards[i].classList.add('shown');
  }
  if (currentService === index) return;
  tabs[currentService].removeAttribute('aria-current');
  tabs[index].setAttribute('aria-current', 'location');
  currentService = index;
}

const banners = all('.banner').map(section => ({section, photo:section.querySelector('.banner__photo')}));
const revealObserver = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    target.classList.add('revealed');
    revealObserver.unobserve(target);
  }
}, {threshold:.15});
for (const target of all('.banner h2, #steps-title, .steps__art, .statement h2, .director, #reviews-title, .reviews__window, #blog-title, .articles, #faq-title')) {
  target.classList.add('ready');
  revealObserver.observe(target);
}

function updateBannerPhotos() {
  for (const banner of banners) {
    const {top, height} = banner.section.getBoundingClientRect();
    if (top > innerHeight || top < -height) continue;
    const distance = (innerHeight - height) / 2 - top;
    const limit = height * .18;
    const shift = reducedMotion.matches ? 0 : Math.max(-limit, Math.min(limit, distance * .08));
    if (banner.lastShift === shift) continue;
    banner.photo.style.transform = shift ? `translate3d(0, ${shift}px, 0)` : '';
    banner.lastShift = shift;
  }
}

const stepTrack = one('.steps__track');
const stepStage = one('.steps__stage');
const steps = all('.steps li');
one('.steps').classList.add('ready');
const scene = one('.hero__scene');
const family = one('.hero__family');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
initQuestions(reducedMotion);

function initReviews() {
  const track = one('.reviews__track');
  const cards = all('.review');
  const scale = one('.reviews__scale');
  const prev = one('.reviews .prev');
  const next = one('.reviews .next');
  const visible = 3;
  const last = cards.length - visible;
  let activeVideo;
  let index = 0;

  function showSlide(position) {
    index = Math.max(0, Math.min(position, last));
    prev.disabled = index === 0;
    next.disabled = index === last;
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
  showSlide(0);
}
initReviews();
const finalScene = one('.final__scene');
const finalForm = one('.final__form');
finalForm.addEventListener('submit', event => event.preventDefault());

// Leave half the remaining viewport below the form so the sticky image
// releases exactly when the form is centered.
new ResizeObserver(([entry]) => {
  finalForm.style.setProperty('--form-height', entry.borderBoxSize[0].blockSize + 'px');
  scheduleScroll();
}).observe(finalForm);

const header = one('.header');
const footerStart = one('#contacts');
const footer = one('footer');
// Use the same masked roll as the header, including for social icons.
for (const link of all('footer a:not(.brand), footer button, .service-menu__panel a')) {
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

function updateConsultation() {
  const {top, height} = finalForm.getBoundingClientRect();
  const viewport = finalScene.clientHeight;
  // The sticky footer sits behind the CTA until its lower edge enters the viewport.
  const footerVisible = Math.round(footerStart.getBoundingClientRect().top) < viewport;
  if (header.inert !== footerVisible) header.inert = footerVisible;
  const travel = (viewport + height) / 2 - 100;
  const progress = Math.min(1, Math.max(0, (viewport - top - 100) / travel));
  if (finalScene.style.getPropertyValue('--progress') !== String(progress)) {
    finalScene.style.setProperty('--progress', progress);
  }
}

let frame;
let previousOffset;

function updateScroll() {
  frame = null;
  const { top, height } = scene.getBoundingClientRect();
  const travel = Math.min(height, Math.max(0, -top));
  const offset = reducedMotion.matches ? 0 : -0.1 * travel;
  if (offset !== previousOffset) {
    family.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : '';
    previousOffset = offset;
  }
  updateConsultation();
  updateBannerPhotos();
  highlightService();
  highlightStage();
}

function highlightStage() {
  if (reducedMotion.matches) return;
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
const dialog = one('dialog');
for (const button of all('[data-action=contact]')) button.onclick = () => dialog.showModal();
dialog.onclick = event => {
  if (event.target === dialog && !dialog.matches(':hover')) dialog.close();
};
