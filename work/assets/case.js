(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.className += " js";

  function init() {
    /* 1. Cinema Reading Progress Bar */
    var bar = document.createElement("div");
    bar.className = "case-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    function onScroll() {
      var h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var f = Math.max(0, Math.min(1, window.scrollY / h));
      bar.style.transform = "scaleX(" + f.toFixed(4) + ")";

      if (!reduced) {
        var frames = document.querySelectorAll(".frame img");
        for (var i = 0; i < frames.length; i++) {
          var img = frames[i], r = img.parentNode.getBoundingClientRect();
          if (r.bottom > 0 && r.top < window.innerHeight) {
            var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
            img.style.transform = "scale(1.04) translateY(" + (p * -14).toFixed(1) + "px)";
          }
        }
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* 2. Staggered Scroll Reveals */
    var els = document.querySelectorAll(".rv");
    if (!("IntersectionObserver" in window) || reduced) {
      for (var i = 0; i < els.length; i++) els[i].classList.add("in");
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
      for (var j = 0; j < els.length; j++) io.observe(els[j]);
    }

    /* 3. Smooth Cinema Curtain Exit on internal case-study / portfolio links */
    if (!reduced) {
      document.body.classList.add("case-entered");
      document.addEventListener("click", function (e) {
        var a = e.target.closest("a[href]");
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
        var href = a.getAttribute("href");
        if (!href || href.indexOf("http") === 0 || href.indexOf("#") === 0) return;
        e.preventDefault();
        document.body.classList.add("case-leaving");
        setTimeout(function () { window.location.href = href; }, 320);
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
