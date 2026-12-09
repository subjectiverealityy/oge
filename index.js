const EMAIL = "oge.o.onuora@gmail.com";

const copyEmailButtons = document.querySelectorAll("[data-copy-email]");
const copyStatus = document.querySelector("[data-copy-status]");
const cardToggles = document.querySelectorAll("[data-card-toggle]");




// modals that have their own link: /#skills and /#extras

function setupHashModal(modal, hash, openLinks, onOpen) {
  function openModal() {
    if (modal.open) return;
    onOpen?.();
    modal.showModal();
  }

  // click an open link: open the modal and add the hash to the URL
  openLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      if (location.hash !== hash) {
        history.pushState({ modal: hash }, "", hash);
      }
      openModal();
    });
  });

  // X button and backdrop click (Escape is handled natively)
  modal.querySelector(".modal__close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });

  // every way of closing ends up here, so the URL stays in sync
  modal.addEventListener("close", () => {
    if (location.hash !== hash) return;

    if (history.state?.modal === hash) {
      history.back(); // we pushed the hash ourselves, so step back
    } else {
      // the visitor landed directly on the hash, so just clean the URL
      history.replaceState(null, "", location.pathname + location.search);
    }
  });

  // browser back/forward buttons, or the hash being edited by hand
  window.addEventListener("popstate", () => {
    if (location.hash === hash) {
      openModal();
    } else if (modal.open) {
      modal.close();
    }
  });

  // visiting the link directly opens the modal
  if (location.hash === hash) openModal();
}

setupHashModal(
  document.getElementById("skills-modal"),
  "#skills",
  document.querySelectorAll("[data-skills-open]"),
);




// "Extras" modal: Learning Resources / Fun Facts / Contact tabs

const extrasModal = document.getElementById("extras-modal");
const extrasModalBody = extrasModal.querySelector(".modal__body");
const extrasTabs = Array.from(extrasModal.querySelectorAll('[role="tab"]'));

function selectTab(selectedTab) {
  extrasTabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1; // only the selected tab is in the Tab order
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
  });
  extrasModalBody.scrollTop = 0;
}

extrasTabs.forEach((tab) => {
  tab.addEventListener("click", () => selectTab(tab));
});

// arrow keys, Home and End move between tabs
extrasModal.querySelector('[role="tablist"]').addEventListener("keydown", (event) => {
  const index = extrasTabs.indexOf(document.activeElement);
  const last = extrasTabs.length - 1;
  const nextIndex = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  }[event.key];

  if (nextIndex === undefined) return;
  event.preventDefault();
  selectTab(extrasTabs[nextIndex]);
  extrasTabs[nextIndex].focus();
});

// always opens on Learning Resources
setupHashModal(
  extrasModal,
  "#extras",
  document.querySelectorAll("[data-extras-open]"),
  () => selectTab(extrasTabs[0]),
);




// copy email

copyEmailButtons.forEach((button) => {
  const label = button.querySelector("span");
  const originalText = label.textContent;

  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      label.textContent = "Copied";
      copyStatus.textContent = "Email address copied";
    } catch {
      label.textContent = EMAIL; // clipboard blocked, so show the address instead
    }
    button.classList.add("is-copied");

    setTimeout(() => {
      label.textContent = originalText;
      copyStatus.textContent = ""; // cleared so copying again is announced again
      button.classList.remove("is-copied");
    }, 2000);
  });
});




// collapsible work cards: "Show more" / "Show less"

cardToggles.forEach((button) => {
  const card = button.closest(".work__card");
  const label = button.querySelector(".work__toggle-label");
  const moreText = label.textContent;

  button.addEventListener("click", () => {
    const open = card.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Show less" : moreText;
  });
});




// UI/UX prototype descriptions: + to open, − to close, one open at a time
// (screen readers hear "Read more about …" and whether it is expanded)

const projectToggles = document.querySelectorAll("[data-project-toggle]");

function setProjectOpen(button, open) {
  button.setAttribute("aria-expanded", String(open));
  button.querySelector(".project__toggle-label").textContent = open ? "−" : "+";
  document.getElementById(button.getAttribute("aria-controls")).classList.toggle("is-open", open);
}

projectToggles.forEach((button) => {
  button.addEventListener("click", () => {
    const opening = button.getAttribute("aria-expanded") !== "true";
    projectToggles.forEach((other) => {
      if (other !== button) setProjectOpen(other, false);
    });
    setProjectOpen(button, opening);
  });
});




// image carousels: previous/next buttons and dots

document.querySelectorAll("[data-carousel]").forEach((carousel) => {
  const track = carousel.querySelector(".carousel__track");
  const slides = track.children;
  const previousButton = carousel.querySelector("[data-carousel-prev]");
  const nextButton = carousel.querySelector("[data-carousel-next]");
  const dotsWrapper = carousel.parentElement.querySelector("[data-carousel-dots]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const currentIndex = () => Math.round(track.scrollLeft / track.clientWidth);

  function goTo(index) {
    track.scrollTo({
      left: index * track.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  // one dot per image
  const dots = Array.from(slides, (slide, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "carousel__dot";
    dot.setAttribute("aria-label", `Image ${index + 1} of ${slides.length}`);
    dot.addEventListener("click", () => goTo(index));
    dotsWrapper.append(dot);
    return dot;
  });

  function update() {
    const index = currentIndex();
    previousButton.disabled = index === 0;
    nextButton.disabled = index === slides.length - 1;
    dots.forEach((dot, dotIndex) => {
      dot.setAttribute("aria-current", String(dotIndex === index));
    });
  }

  previousButton.addEventListener("click", () => goTo(currentIndex() - 1));
  nextButton.addEventListener("click", () => goTo(currentIndex() + 1));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});




// full screen images: click (or Enter/Space) to open, click anywhere or Escape to close

const lightbox = document.getElementById("lightbox");
const lightboxImage = lightbox.querySelector(".lightbox__image");

function openLightbox(image) {
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  lightbox.showModal();
}

document.querySelectorAll(".media__image img").forEach((image) => {
  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.setAttribute("aria-haspopup", "dialog");

  image.addEventListener("click", () => openLightbox(image));
  image.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openLightbox(image);
    }
  });
});

lightbox.addEventListener("click", () => lightbox.close());




// media: no right-click menu ("Save image as…" / "Save video as…")

document.addEventListener("contextmenu", (event) => {
  if (event.target.closest("img, video")) event.preventDefault();
});
