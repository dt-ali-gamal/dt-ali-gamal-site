(function () {
  "use strict";

  /* ---------- mobile menu ---------- */
  var btn = document.querySelector(".menu-btn");
  var menu = document.getElementById("mobileMenu");

  if (btn && menu) {
    btn.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      btn.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------- video modal ---------- */
  var modal = document.getElementById("videoModal");
  if (modal) {
    var player = modal.querySelector("video");
    var modalTitle = modal.querySelector(".modal-title");
    var closeBtn = modal.querySelector(".modal-close");

    function openVideo(card) {
      var src = card.getAttribute("data-video");
      var title = card.getAttribute("data-title") || "";
      if (!src) return;
      player.src = src;
      modalTitle.textContent = title;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      player.play().catch(function () {});
    }

    function closeVideo() {
      player.pause();
      player.removeAttribute("src");
      player.load();
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    Array.prototype.forEach.call(document.querySelectorAll(".video-card"), function (card) {
      card.addEventListener("click", function () { openVideo(card); });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeVideo);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeVideo();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeVideo();
    });
  }

  /* ---------- placeholder links ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-pending]"), function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); });
  });

  /* ---------- mark current nav item ---------- */
  var path = window.location.pathname.split("/").pop() || "index.html";
  Array.prototype.forEach.call(document.querySelectorAll("[data-page]"), function (link) {
    if (link.getAttribute("data-page") === path) link.classList.add("is-active");
  });
})();
