(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Nav background on scroll
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Scroll reveal (staggered within a row)
  const items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const siblings = [...entry.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
        entry.target.style.transitionDelay = `${Math.min(siblings.indexOf(entry.target), 5) * 90}ms`;
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  // Count-up stats
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    if (reduce) { el.textContent = target; return; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start - 600) / 1200, 1);
      el.textContent = Math.round(Math.max(p, 0) * target);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Typing effect
  const typed = document.getElementById("typed");
  const words = ["clean websites", "useful web apps", "fast, readable code", "great user experiences"];
  if (!reduce) {
    let w = 0, c = words[0].length, deleting = true;
    const step = () => {
      const word = words[w];
      typed.textContent = word.slice(0, c);
      if (deleting) {
        c--;
        if (c < 0) { deleting = false; w = (w + 1) % words.length; c = 0; }
        setTimeout(step, 35);
      } else {
        c++;
        if (c > words[w].length) { deleting = true; c = words[w].length; return setTimeout(step, 1800); }
        setTimeout(step, 75);
      }
    };
    setTimeout(step, 2200);
  }
})();
