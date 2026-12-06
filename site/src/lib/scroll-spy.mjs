/**
 * Highlight the active section link in a sticky TOC or jump bar while scrolling,
 * and move an optional `.sb-toc-mark` indicator onto the active link.
 */
export function initScrollSpy(selector = '[data-scroll-spy]') {
  document.querySelectorAll(selector).forEach((container) => {
    if (container.dataset.spyBound === 'true') return;
    container.dataset.spyBound = 'true';

    const links = [...container.querySelectorAll('a[href^="#"]')];
    if (!links.length) return;

    const pairs = links
      .map((link) => {
        const id = link.getAttribute('href')?.slice(1);
        const target = id ? document.getElementById(id) : null;
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    if (!pairs.length) return;

    const mark = container.querySelector('.sb-toc-mark');
    const update = () => {
      let activeIndex = 0;
      pairs.forEach(({ target }, index) => {
        if (target.getBoundingClientRect().top < 160) {
          activeIndex = index;
        }
      });

      pairs.forEach(({ link }, index) => {
        link.classList.toggle('on', index === activeIndex);
      });

      if (mark instanceof HTMLElement) {
        const activeLink = pairs[activeIndex].link;
        mark.style.transform = `translateY(${activeLink.offsetTop}px)`;
        mark.style.height = `${activeLink.offsetHeight}px`;
      }
    };

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  });
}
