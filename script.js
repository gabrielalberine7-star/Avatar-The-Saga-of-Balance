const root = document.documentElement;
const body = document.body;
const hero = document.querySelector(".hero");
const avatarButton = document.querySelector("#avatarButton");
const transitionGif = document.querySelector("#avatarTransitionGif");
const particleField = document.querySelector('[data-particles="hero"]');
const cursorLight = document.querySelector(".cursor-light");
const revealElements = document.querySelectorAll(".reveal");
const timelineItems = document.querySelectorAll(".timeline-item");
const heroParallaxLayers = document.querySelectorAll(".hero-parallax:not(.character-stage)");
const eraParallaxLayers = document.querySelectorAll(".era-parallax, .era-bg");

let avatarLocked = false;
let currentProgress = 0;
let targetProgress = 0;
let transitionGifStarted = false;
let lastMouseX = window.innerWidth / 2;
let lastMouseY = window.innerHeight / 2;

const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);

// Keep every visual layer synced to a single 0..1 Avatar State progress value.
function setAvatarProgress(value) {
  currentProgress = clamp(value);
  root.style.setProperty("--progress", currentProgress.toFixed(3));
  avatarButton?.setAttribute("aria-pressed", currentProgress > 0.72 ? "true" : "false");
}

// The GIF is loaded only when the transformation begins, so the page opens on the base frame.
function playTransitionGif(restart = false) {
  const source = transitionGif?.dataset.src;
  if (!transitionGif || !source) return;
  if (!restart && transitionGifStarted) return;

  transitionGifStarted = true;
  transitionGif.removeAttribute("src");
  requestAnimationFrame(() => {
    transitionGif.src = `${source}?play=${Date.now()}`;
  });
}

// Scrolling through the hero gradually pushes the transformation forward.
function updateScrollProgress() {
  if (!hero) return;

  const heroHeight = Math.max(hero.offsetHeight, 1);
  const scrollProgress = clamp(window.scrollY / (heroHeight * 0.72));
  targetProgress = avatarLocked ? 1 : scrollProgress;
  if (scrollProgress > 0.12) playTransitionGif();

  eraParallaxLayers.forEach((layer) => {
    const rect = layer.closest(".era-section")?.getBoundingClientRect();
    if (!rect) return;

    const speed = Number(layer.dataset.speed || 0.12);
    const shift = `${rect.top * speed * -0.18}px`;
    if (layer.classList.contains("era-bg")) {
      layer.style.setProperty("--era-shift", shift);
    } else {
      layer.style.setProperty("--cloud-shift", shift);
    }
  });
}

// Smoothly eases scroll/button changes so the morph feels cinematic instead of abrupt.
function animateAvatarProgress() {
  const diff = targetProgress - currentProgress;
  setAvatarProgress(currentProgress + diff * 0.075);
  requestAnimationFrame(animateAvatarProgress);
}

// Button-triggered transformation: flash, screen shake, aura lock, and particle burst.
function triggerAvatarState() {
  avatarLocked = true;
  targetProgress = 1;
  playTransitionGif(true);

  hero?.classList.remove("flash");
  body.classList.remove("avatar-engaged");

  requestAnimationFrame(() => {
    hero?.classList.add("flash");
    body.classList.add("avatar-engaged");
    createParticleBurst();
  });

  window.setTimeout(() => {
    hero?.classList.remove("flash");
    body.classList.remove("avatar-engaged");
  }, 950);
}

// Ambient spirit particles for the hero.
function createFloatingParticles() {
  if (!particleField) return;

  const colors = [
    "rgba(101, 217, 255, 0.86)",
    "rgba(255, 255, 255, 0.78)",
    "rgba(255, 143, 53, 0.68)",
    "rgba(128, 208, 107, 0.64)",
    "rgba(255, 244, 206, 0.72)"
  ];

  const fragment = document.createDocumentFragment();
  const particleCount = window.matchMedia("(max-width: 760px)").matches ? 46 : 82;

  for (let index = 0; index < particleCount; index += 1) {
    const particle = document.createElement("span");
    const size = Math.random() * 4 + 1.5;
    const color = colors[Math.floor(Math.random() * colors.length)];

    particle.className = "particle";
    particle.style.setProperty("--x", `${Math.random() * 100}%`);
    particle.style.setProperty("--y", `${Math.random() * 100 + 12}%`);
    particle.style.setProperty("--size", `${size}px`);
    particle.style.setProperty("--opacity", `${Math.random() * 0.55 + 0.18}`);
    particle.style.setProperty("--color", color);
    particle.style.setProperty("--duration", `${Math.random() * 11 + 9}s`);
    particle.style.setProperty("--delay", `${Math.random() * -16}s`);
    particle.style.setProperty("--drift", `${(Math.random() - 0.5) * 18}rem`);
    fragment.appendChild(particle);
  }

  particleField.appendChild(fragment);
}

// One-shot burst used during the Avatar State trigger.
function createParticleBurst() {
  if (!particleField) return;

  const fragment = document.createDocumentFragment();
  const burstCount = window.matchMedia("(max-width: 760px)").matches ? 34 : 64;

  for (let index = 0; index < burstCount; index += 1) {
    const particle = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 340 + 80;
    const size = Math.random() * 5 + 2;

    particle.className = "particle burst";
    particle.style.setProperty("--x", "62%");
    particle.style.setProperty("--y", "48%");
    particle.style.setProperty("--size", `${size}px`);
    particle.style.setProperty("--opacity", "1");
    particle.style.setProperty("--color", Math.random() > 0.35 ? "rgba(144, 232, 255, 0.96)" : "rgba(255, 255, 255, 0.96)");
    particle.style.setProperty("--duration", "950ms");
    particle.style.setProperty("--delay", "0ms");
    particle.style.setProperty("--drift", "0px");
    particle.style.setProperty("--burst-x", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--burst-y", `${Math.sin(angle) * distance}px`);
    fragment.appendChild(particle);
  }

  particleField.appendChild(fragment);

  window.setTimeout(() => {
    particleField.querySelectorAll(".particle.burst").forEach((particle) => particle.remove());
  }, 1100);
}

// Reveals content as each section enters the viewport.
function setupRevealAnimations() {
  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: "0px 0px -12% 0px",
    threshold: 0.18
  });

  revealElements.forEach((element) => observer.observe(element));
}

// Adds active glow behavior for mouse and keyboard users.
function setupTimelineInteraction() {
  timelineItems.forEach((item) => {
    item.addEventListener("mouseenter", () => {
      timelineItems.forEach((otherItem) => otherItem.classList.remove("is-active"));
      item.classList.add("is-active");
    });

    item.addEventListener("focus", () => {
      timelineItems.forEach((otherItem) => otherItem.classList.remove("is-active"));
      item.classList.add("is-active");
    });

    item.addEventListener("mouseleave", () => item.classList.remove("is-active"));
    item.addEventListener("blur", () => item.classList.remove("is-active"));
  });
}

// Mouse movement drives subtle hero depth and the soft cursor light.
function setupMouseParallax() {
  window.addEventListener("mousemove", (event) => {
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    const x = (event.clientX / window.innerWidth - 0.5) * 32;
    const y = (event.clientY / window.innerHeight - 0.5) * 32;

    root.style.setProperty("--mx", `${x}px`);
    root.style.setProperty("--my", `${y}px`);
    root.style.setProperty("--cursor-x", `${event.clientX}px`);
    root.style.setProperty("--cursor-y", `${event.clientY}px`);

    heroParallaxLayers.forEach((layer) => {
      const depth = Number(layer.dataset.depth || 0.1);
      layer.style.transform = `translate3d(${x * depth}px, ${y * depth}px, 0)`;
    });
  }, { passive: true });

  window.addEventListener("mouseleave", () => {
    cursorLight?.style.setProperty("opacity", "0");
  });

  window.addEventListener("mouseenter", () => {
    cursorLight?.style.setProperty("opacity", "0.55");
    root.style.setProperty("--cursor-x", `${lastMouseX}px`);
    root.style.setProperty("--cursor-y", `${lastMouseY}px`);
  });
}

function setupButton() {
  avatarButton?.addEventListener("click", triggerAvatarState);
}

function setupScrollListener() {
  let ticking = false;

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScrollProgress();
      ticking = false;
    });
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  updateScrollProgress();
}

createFloatingParticles();
setupRevealAnimations();
setupTimelineInteraction();
setupMouseParallax();
setupButton();
setupScrollListener();
animateAvatarProgress();
