(function () {
  "use strict";
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function createBird(host, options) {
    options = options || {};
    var canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;outline:none;";
    host.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var img = new Image();
    img.src = "/bird.png";
    var imgReady = false;
    img.onload = function () { imgReady = true; };
    var keys = new Set(), buttons = new Set();
    var smoothX = 0, smoothY = 0;
    var mouseActiveAt = performance.now();
    var lastKeyAt = 0;
    var blinkUntil = 0, nextBlink = performance.now() + 2000;
    var tiltUntil = 0, nextTilt = performance.now() + 6000;
    var sleepMinutes = options.sleepMinutes || 5;
    var afterRender = null, destroyed = false, state = "idle";
    var mouseNudge = { x: 0, y: 0 };

    function resize() {
      var dpr = options.pixelRatio || window.devicePixelRatio || 1;
      var w = host.clientWidth || 660, h2 = host.clientHeight || 480;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h2 * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    function rand01() { return Math.random(); }

    function draw(now) {
      if (destroyed) return;
      var w = host.clientWidth || 660, h = host.clientHeight || 480;
      ctx.clearRect(0, 0, w, h);
      var idleMs = sleepMinutes * 60 * 1000;
      var sleeping = (now - mouseActiveAt > idleMs) && (now - lastKeyAt > idleMs);
      if (sleeping) state = "sleeping";
      else if (buttons.has("left")) state = "petting";
      else if (keys.size > 0) state = "typing";
      else state = "idle";
      if (now >= nextBlink) { blinkUntil = now + 140; nextBlink = now + 2000 + rand01() * 4000; }
      if (now >= nextTilt) { tiltUntil = now + 800; nextTilt = now + 6000 + rand01() * 8000; }
      var blinking = now < blinkUntil, tilting = now < tiltUntil;
      var breathe = 1 + 0.015 * Math.sin(now / 900);
      var tilt = tilting ? Math.sin(now / 400) * 0.08 : 0;
      var spriteSize = Math.min(w, h) * 0.72 * breathe;
      var cx = w * 0.5 + smoothX * 26 + mouseNudge.x * 40;
      var cy = h * 0.58 + smoothY * 18 + Math.sin(now / 900) * 3 + mouseNudge.y * 30;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      if (imgReady) {
        ctx.drawImage(img, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
        if (blinking || sleeping) {
          ctx.save();
          ctx.fillStyle = "rgba(239,231,216,0.94)";
          ctx.beginPath();
          ctx.ellipse(-spriteSize * 0.10, -spriteSize * 0.08, spriteSize * 0.045, spriteSize * 0.012, 0, 0, Math.PI * 2);
          ctx.ellipse(spriteSize * 0.10, -spriteSize * 0.08, spriteSize * 0.045, spriteSize * 0.012, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (sleeping) {
          ctx.font = Math.round(spriteSize * 0.10) + "px serif";
          ctx.fillStyle = "rgba(90,80,70,0.7)";
          for (var i = 0; i < 3; i++) {
            var zx = spriteSize * 0.30 + i * spriteSize * 0.09;
            var zy = -spriteSize * 0.30 - ((now / 1200 + i) % 1) * spriteSize * 0.16;
            ctx.fillText("z", zx, zy);
          }
        }
      } else {
        ctx.fillStyle = "#EFE7D8";
        ctx.beginPath(); ctx.ellipse(0, 0, spriteSize * 0.28, spriteSize * 0.32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#E8D9A8";
        ctx.beginPath(); ctx.moveTo(-6, -spriteSize * 0.28); ctx.lineTo(0, -spriteSize * 0.42); ctx.lineTo(8, -spriteSize * 0.28); ctx.fill();
        ctx.fillStyle = "#4A4038";
        ctx.beginPath(); ctx.arc(-spriteSize * 0.09, -spriteSize * 0.06, spriteSize * 0.022, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(spriteSize * 0.09, -spriteSize * 0.06, spriteSize * 0.022, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (state === "typing" || state === "petting") {
        var hearts = state === "petting" ? 3 : 1;
        for (var j = 0; j < hearts; j++) {
          var t = ((now / 900) + j * 0.33) % 1;
          var hx = cx + Math.sin(now / 500 + j) * 20 + (j - 1) * 22;
          var hy = cy - spriteSize * 0.42 - t * 40;
          ctx.globalAlpha = 1 - t;
          ctx.fillStyle = "#D98C9A";
          ctx.beginPath();
          ctx.arc(hx - 4, hy - 3, 4, 0, Math.PI * 2);
          ctx.arc(hx + 4, hy - 3, 4, 0, Math.PI * 2);
          ctx.moveTo(hx - 8, hy); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx, hy + 9); ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      if (afterRender) afterRender();
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);

    return {
      setInput: function (k, b) { keys = k; buttons = b; if (k && k.size > 0) lastKeyAt = performance.now(); if (b && b.size > 0) mouseActiveAt = performance.now(); },
      tap: function () { lastKeyAt = performance.now(); },
      setOptions: function (o) { if (o && typeof o.sleepMinutes === "number") sleepMinutes = o.sleepMinutes; },
      setCustomCoat: function () {},
      mouseMoved: function () { mouseActiveAt = performance.now(); },
      mouseWheel: function (d) { mouseNudge.y = clamp(mouseNudge.y + (d > 0 ? 0.02 : -0.02), -0.1, 0.1); },
      clear: function () { keys.clear(); buttons.clear(); },
      state: function () { return state; },
      idleAction: function () { tiltUntil = performance.now() + 900; return "tilt"; },
      headSideAt: function (x, y) {
        var rect = host.getBoundingClientRect();
        var nx = (x - rect.left) / rect.width - 0.5, ny = (y - rect.top) / rect.height - 0.5;
        return (Math.abs(nx) < 0.35 && Math.abs(ny) < 0.4) ? (nx > 0 ? 1 : -1) : 0;
      },
      hitRegions: function () { var w = host.clientWidth, h = host.clientHeight; return [[w * 0.3, h * 0.25, w * 0.4, h * 0.6]]; },
      setPointerNdc: function (x, y) { smoothX = x; smoothY = y; },
      setMouseActive: function () { mouseActiveAt = performance.now(); },
      nudgeMouse: function (dx, dy) { mouseNudge.x = clamp(mouseNudge.x + dx, -0.2, 0.2); mouseNudge.y = clamp(mouseNudge.y + dy, -0.2, 0.2); },
      setLayout: function () {},
      setAfterRender: function (cb) { afterRender = cb; },
      captureFrame: function () { return null; },
      destroy: function () { destroyed = true; }
    };
  }
  window.createCat = createBird;
})();
