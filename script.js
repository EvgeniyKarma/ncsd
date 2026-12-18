const root = document.documentElement;
const photo = document.querySelector('.hero__family');
root.classList.add('motion-enabled');
const photoReady = photo.decode().catch(() => {});
Promise.all([document.fonts.ready, photoReady]).then(() => {
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));
});
