const slides = [...document.querySelectorAll(".slide")];
const stage = document.querySelector(".stage");
const counter = document.querySelector("#counter");
const progressBar = document.querySelector("#progressBar");
const prevButton = document.querySelector("#prev");
const nextButton = document.querySelector("#next");
const fullscreenButton = document.querySelector("#fullscreen");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const transitionTime = 680;
let current = -1;
let transitionTimer;
let animating = false;
let queuedDirection = 0;
let pointerFrame;

function clampSlide(index) {
  return Math.max(0, Math.min(index, slides.length - 1));
}

function updateInterface() {
  counter.textContent = `${String(current + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  progressBar.style.width = `${((current + 1) / slides.length) * 100}%`;
  document.title = `${slides[current].dataset.title} | Automação no Mercado de Trabalho`;
  history.replaceState(null, "", `#${current + 1}`);

  prevButton.disabled = current === 0;
  nextButton.disabled = current === slides.length - 1;
  prevButton.setAttribute("aria-disabled", String(prevButton.disabled));
  nextButton.setAttribute("aria-disabled", String(nextButton.disabled));
}

function clearMotionClasses(slide) {
  slide.classList.remove(
    "enter-forward",
    "enter-backward",
    "leaving",
    "leave-forward",
    "leave-backward"
  );
}

function showSlide(index, direction = 1, immediate = false) {
  const targetIndex = clampSlide(index);

  if (targetIndex === current && current >= 0) {
    updateInterface();
    return;
  }

  const previous = current >= 0 ? slides[current] : null;
  const target = slides[targetIndex];
  const resolvedDirection = direction || (targetIndex > current ? 1 : -1);

  window.clearTimeout(transitionTimer);

  slides.forEach((slide) => {
    if (slide !== previous && slide !== target) {
      clearMotionClasses(slide);
      slide.classList.remove("active");
      slide.setAttribute("aria-hidden", "true");
    }
  });

  if (previous) {
    previous.classList.remove("active", "enter-forward", "enter-backward");
    previous.classList.add(
      "leaving",
      resolvedDirection > 0 ? "leave-forward" : "leave-backward"
    );
    previous.setAttribute("aria-hidden", "true");
  }

  clearMotionClasses(target);
  target.classList.add("active");
  target.setAttribute("aria-hidden", "false");

  if (!immediate && !reducedMotion.matches) {
    target.classList.add(resolvedDirection > 0 ? "enter-forward" : "enter-backward");
    animating = true;
  }

  current = targetIndex;
  updateInterface();

  transitionTimer = window.setTimeout(() => {
    if (previous) clearMotionClasses(previous);
    clearMotionClasses(target);
    animating = false;

    if (queuedDirection) {
      const directionToRun = queuedDirection;
      queuedDirection = 0;
      move(directionToRun);
    }
  }, immediate || reducedMotion.matches ? 0 : transitionTime);
}

function move(direction) {
  if (animating) {
    queuedDirection = direction;
    return;
  }

  const target = clampSlide(current + direction);
  if (target !== current) showSlide(target, direction);
}

prevButton.addEventListener("click", () => move(-1));
nextButton.addEventListener("click", () => move(1));

fullscreenButton.addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    fullscreenButton.blur();
  }
});

document.addEventListener("fullscreenchange", () => {
  fullscreenButton.setAttribute(
    "aria-label",
    document.fullscreenElement ? "Sair da tela cheia" : "Alternar tela cheia"
  );
});

document.addEventListener("keydown", (event) => {
  if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key)) {
    event.preventDefault();
    move(1);
  }

  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
    event.preventDefault();
    move(-1);
  }

  if (event.key === "Home") showSlide(0, -1);
  if (event.key === "End") showSlide(slides.length - 1, 1);
  if (event.key.toLowerCase() === "f") fullscreenButton.click();
  if (event.key.toLowerCase() === "p") window.print();
});

let touchStartX = 0;

document.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].screenX;
}, { passive: true });

document.addEventListener("touchend", (event) => {
  const distance = event.changedTouches[0].screenX - touchStartX;
  if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1);
}, { passive: true });

stage.addEventListener("pointermove", (event) => {
  if (reducedMotion.matches) return;

  window.cancelAnimationFrame(pointerFrame);
  pointerFrame = window.requestAnimationFrame(() => {
    const bounds = stage.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;

    stage.style.setProperty("--parallax-x", `${x * -7}px`);
    stage.style.setProperty("--parallax-y", `${y * -5}px`);
    stage.style.setProperty("--parallax-x-soft", `${x * 4}px`);
    stage.style.setProperty("--parallax-y-soft", `${y * 3}px`);
  });
});

stage.addEventListener("pointerleave", () => {
  stage.style.setProperty("--parallax-x", "0px");
  stage.style.setProperty("--parallax-y", "0px");
  stage.style.setProperty("--parallax-x-soft", "0px");
  stage.style.setProperty("--parallax-y-soft", "0px");
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) queuedDirection = 0;
});

const initialSlide = Number.parseInt(location.hash.slice(1), 10);
const initialIndex = Number.isFinite(initialSlide) ? initialSlide - 1 : 0;

slides.forEach((slide) => {
  clearMotionClasses(slide);
  slide.classList.remove("active");
  slide.setAttribute("aria-hidden", "true");
});

showSlide(initialIndex, 1, true);
