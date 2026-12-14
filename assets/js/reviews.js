(() => {
  // Set this to the owner's public Apps Script /exec URL after setup.
  // An empty URL keeps the private Pageclip form. See ratings/README.md.
  const RATINGS_URL = "";

  function submissionId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
  }

  async function ratingsRequest(body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16000);
    try {
      // A regular form POST avoids a cross-origin preflight. Google redirects
      // ContentService responses, so verify the final JSON before confirming.
      const response = await fetch(RATINGS_URL, {
        signal: controller.signal,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        ...(body ? { method: "POST", body: new URLSearchParams(body) } : {}),
      });
      if (!response.ok) throw new Error("Ratings service unavailable");
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  function publicReview({ rating, comment }) {
    const figure = document.createElement("figure");
    const stars = document.createElement("span");
    stars.className = "stars";
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", rating + " out of 5 stars");
    stars.textContent = "★".repeat(rating) + "☆".repeat(5 - rating);
    const quote = document.createElement("blockquote");
    quote.textContent = "“" + comment + "”";
    const caption = document.createElement("figcaption");
    caption.textContent = "Website review";
    figure.append(stars, quote, caption);
    return figure;
  }

  async function loadRatings(section, add) {
    try {
      const { count, sum, reviews } = await ratingsRequest();
      if (
        !Number.isSafeInteger(count) ||
        count < 1 ||
        !Number.isSafeInteger(sum) ||
        sum < count ||
        sum > 5 * count ||
        !Array.isArray(reviews)
      )
        return;
      const score = document.createElement("p");
      score.className = "website-score";
      const value = document.createElement("strong");
      value.textContent = "★ " + (sum / count).toFixed(1) + " / 5";
      score.append(
        value,
        " " + count + " website " + (count === 1 ? "rating" : "ratings"),
      );
      section.querySelector("h2").after(score);
      const comments = reviews
        .slice(0, 12)
        .filter(
          (r) =>
            Number.isInteger(r?.rating) &&
            r.rating >= 1 &&
            r.rating <= 5 &&
            typeof r.comment === "string" &&
            r.comment.trim().length &&
            r.comment.length <= 180,
        );
      if (comments.length) add(comments.map(publicReview));
    } catch {
      // Keep the existing quotes visible if the public feed is unavailable.
    }
  }

  function setupReviews(section) {
    const controls = section.querySelector(".review-controls");
    const quotes = section.querySelector(".quotes");
    const slides = [...quotes.children];
    const dialog = document.querySelector("#review-dialog");
    let index = 0,
      visible = false,
      hovering = false,
      timer;
    function rotate() {
      clearTimeout(timer);
      const reading =
        hovering || section.matches(":focus-within") || dialog.open;
      quotes.setAttribute("aria-live", reading ? "polite" : "off");
      if (visible && !reading && !document.hidden)
        timer = setTimeout(() => show(1), 8000);
    }
    function show(step) {
      quotes.classList.toggle("previous", step < 0);
      index = (index + slides.length + step) % slides.length;
      slides.forEach((slide, i) => {
        slide.setAttribute("aria-hidden", String(i !== index));
        slide.classList.toggle("current", i === index);
      });
      controls.querySelector(".review-count").textContent =
        index + 1 + " / " + slides.length;
      rotate();
    }
    controls.hidden = false;
    quotes.classList.add("rotating");
    show(0);
    controls.querySelector("[data-prev]").onclick = () => show(-1);
    controls.querySelector("[data-next]").onclick = () => show(1);
    section.addEventListener("focusin", rotate);
    section.addEventListener("focusout", rotate);
    quotes.addEventListener("pointerenter", (event) => {
      hovering = event.pointerType === "mouse";
      rotate();
    });
    quotes.addEventListener("pointerleave", () => {
      hovering = false;
      rotate();
    });
    document.addEventListener("visibilitychange", rotate);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      rotate();
    }).observe(quotes);
    const write = section.querySelector("[data-write]");
    write.hidden = false;
    write.onclick = () => {
      dialog.showModal();
      rotate();
    };
    dialog.addEventListener("close", rotate);
    dialog.querySelector(".dismiss").onclick = () => dialog.close();
    const publicMode =
      !!RATINGS_URL && dialog.querySelector("form").hasAttribute("action");
    setupFeedback(dialog, publicMode);
    if (publicMode) {
      // Start below the fold. Keep the active quote in place if the customer
      // is already reading or using the carousel when the feed arrives.
      const near = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          near.disconnect();
          loadRatings(section, (items) => {
            const active = slides[index];
            quotes.prepend(...items);
            slides.unshift(...items);
            index = visible ? slides.indexOf(active) : 0;
            show(0);
          });
        },
        { rootMargin: "900px 0px" },
      );
      near.observe(section);
    }
  }

  function setupFeedback(dialog, publicMode) {
    const form = dialog.querySelector("form");
    if (!form.hasAttribute("action")) return;
    const submit = form.querySelector(".send-review");
    const status = dialog.querySelector('[role="status"]');
    const email = dialog.querySelector(".email-review");
    let id;
    if (publicMode) {
      dialog.querySelector("#privacy").textContent =
        "Your rating and comment may be published here after review. Leave out personal details.";
      submit.firstChild.textContent = "Share review ";
      form.elements.message.maxLength = 180;
      form.addEventListener("input", () => {
        id = undefined;
      });
    }
    email.onclick = () => {
      if (!form.reportValidity()) return;
      const message = form.elements.message.value.trim();
      const body = "Rating: " + form.elements.rating.value + "/5\n\n" + message;
      const address = document.querySelector(
        '.footer-direct a[href^="mailto:"]',
      ).href;
      location.href =
        address +
        "?subject=Private%20customer%20review&body=" +
        encodeURIComponent(body);
    };
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      const data = Object.fromEntries(new FormData(form));
      if (form.elements.website.value) return;
      delete data.website;
      data.message = data.message.trim();
      submit.disabled = true;
      form.inert = true;
      email.hidden = true;
      status.textContent = "Sending your review…";
      try {
        if (publicMode) {
          id ||= submissionId();
          const result = await ratingsRequest({
            rating: data.rating,
            comment: data.message,
            consent: "public-v1",
            id,
          });
          if (result?.ok !== true || result.id !== id)
            throw new Error("Unconfirmed rating");
          id = undefined;
        } else {
          data.message ||= data.rating + " out of 5 stars";
          await sendToPageclip(form, data);
        }
        form.reset();
        if (!dialog.open) {
          status.textContent = "";
          return;
        }
        form.hidden = true;
        status.textContent = publicMode
          ? "Thank you. Your review is awaiting approval."
          : "Thank you. Your review was sent privately to our team.";
        dialog.querySelector(".dismiss").focus();
      } catch {
        status.textContent =
          "We couldn’t confirm receipt. Try again or send private feedback by email.";
        email.hidden = false;
      } finally {
        form.inert = false;
        submit.disabled = false;
      }
    });
    dialog.addEventListener("close", () => {
      if (form.hidden) {
        form.hidden = false;
        status.textContent = "";
      }
    });
  }

  document.querySelectorAll("#reviews").forEach(setupReviews);
})();
