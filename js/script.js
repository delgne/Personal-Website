(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Starfield speed multiplier, raised during a launch
  let boost = 1;

  function setupProgressBar() {
    const bar = $('#bar');
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    addEventListener('scroll', update, { passive: true });
  }

  function countUp(element) {
    if (reducedMotion || !element.dataset.n) return;

    const target = Number(element.dataset.n);
    const start = performance.now();
    const step = (time) => {
      const progress = Math.min((time - start) / 900, 1);
      element.textContent = Math.round(target * progress);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function setupScrollReveal() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;

          target.classList.add('in');
          const number = target.querySelector('b');
          if (number) countUp(number);
          observer.unobserve(target);
        });
      },
      { threshold: 0.12 },
    );
    $$('.reveal').forEach((element) => observer.observe(element));
  }

  // Highlights the nav link for the section on screen
  function setupScrollSpy() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;

          $$('nav a').forEach((link) => {
            link.classList.toggle('on', link.hash === `#${target.id}`);
          });
        });
      },
      { rootMargin: '-45% 0px -50%' },
    );
    $$('header, section').forEach((section) => observer.observe(section));
  }

  function setupCardSpotlight() {
    $$('.card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--x', `${event.clientX - box.left}px`);
        card.style.setProperty('--y', `${event.clientY - box.top}px`);
      });
    });
  }

  // Only animates while the hero is on screen
  function setupStarfield() {
    const canvas = $('#stars');
    const context = canvas.getContext('2d');
    let width;
    let height;
    let stars = [];
    let frame = 0;
    let visible = true;
    let lastTime = 0;
    let lastWindowWidth = innerWidth;

    function draw(elapsed) {
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#e8eefc';

      for (const star of stars) {
        star.y += star.depth * boost * elapsed * 0.012;
        if (star.y > height) {
          star.y = 0;
          star.x = Math.random() * width;
        }

        const size = star.depth * 2;
        context.globalAlpha = star.depth * 0.8;
        context.fillRect(star.x, star.y, size, size * Math.max(1, boost / 3));
      }
    }

    function resize() {
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = Math.min(110, Math.floor((width * height) / 7000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        depth: Math.random() * 0.9 + 0.1,
      }));
      draw(0);
    }

    function loop(time) {
      draw(Math.min(time - lastTime, 50));
      lastTime = time;
      frame = visible ? requestAnimationFrame(loop) : 0;
    }

    resize();

    // Ignore height-only changes, such as a phone's address bar hiding
    addEventListener('resize', () => {
      if (innerWidth !== lastWindowWidth) {
        lastWindowWidth = innerWidth;
        resize();
      }
    });

    if (reducedMotion) return;

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(loop);
      }
    }).observe(canvas);
  }

  function setupLaunchButton() {
    const button = $('#launch');
    const ship = $('#ship');
    const drawing = $('.draw');

    function land(event) {
      drawing.classList.remove('firing');
      boost = 1;
      event.target.cancel();
      ship.animate([{ opacity: 0 }, { opacity: 1 }], 700);
      button.disabled = false;
      button.textContent = '▲ Launch again';
    }

    function liftOff() {
      button.textContent = 'Liftoff!';
      drawing.classList.add('firing');
      boost = 14;

      const flight = ship.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(3px)', offset: 0.12 },
          { transform: 'translateY(-900px)' },
        ],
        { duration: 2500, easing: 'cubic-bezier(.6, 0, .9, .6)', fill: 'forwards' },
      );
      flight.onfinish = land;
    }

    button.addEventListener('click', () => {
      let seconds = 3;
      button.disabled = true;
      button.textContent = `T-${seconds}`;

      const countdown = setInterval(() => {
        seconds -= 1;
        if (seconds > 0) {
          button.textContent = `T-${seconds}`;
          return;
        }
        clearInterval(countdown);
        liftOff();
      }, 1000);
    });
  }

  setupProgressBar();
  setupScrollReveal();
  setupScrollSpy();
  setupCardSpotlight();
  setupStarfield();
  setupLaunchButton();
})();
