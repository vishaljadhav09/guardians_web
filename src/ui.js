/* ============================================================
   GUARDIANS OF GAIA — SHARED UI
   HUD bits, overlays, fact-cards and toasts that every stage and
   the world map reuse, so the "feel" is consistent everywhere.

   PERFORMANCE HELPERS (use from per-frame / per-step code instead of
   writing the DOM directly; each only touches the DOM when the value
   actually changed, so an unchanged HUD costs no style/layout work):

     GOGUi.setText(el, value)        el.textContent = String(value), only if
                                     it differs from the last value set here.
     GOGUi.setStyle(el, prop, value) el.style[prop] = value (camelCase, or a
                                     "--custom-prop" / "css-name"), only on
                                     change.
     GOGUi.setClass(el, cls, on)     classList.toggle(cls, !!on), only on
                                     change.

   The "last value" is cached on the element, so write that property through
   these helpers only (a direct write in between is not noticed).

   GOGUi.paused is true while a modal such as the 📖 info pop-up is open.
   A stage should return early from update() AND skip its draw work while it
   is set (GameLoop still calls draw() on steps, so check it there too, or
   call loop.forceDraw() once after it clears).
   ============================================================ */

(function (global) {
  "use strict";

  // DOM writes only on change (see header).
  function setText(el, value) {
    if (!el) return;
    var s = String(value);
    if (el._gogText === s) return;
    el._gogText = s;
    el.textContent = s;
  }

  function setStyle(el, prop, value) {
    if (!el) return;
    var cache = el._gogStyle || (el._gogStyle = {});
    var v = String(value);
    if (cache[prop] === v) return;
    cache[prop] = v;
    if (prop.charAt(0) === "-" || prop.indexOf("-") > 0) el.style.setProperty(prop, v);
    else el.style[prop] = v;
  }

  function setClass(el, cls, on) {
    if (!el) return;
    var cache = el._gogCls || (el._gogCls = {});
    var flag = !!on;
    if (cache[cls] === flag) return;
    cache[cls] = flag;
    el.classList.toggle(cls, flag);
  }

  function starsMarkup(count, max, plainIcons) {
    max = max || 3;
    var out = "";
    for (var i = 0; i < max; i++) {
      if (plainIcons) {
        out += '<span class="gog-star-mark' + (i < count ? " on" : "") + '" aria-hidden="true"></span>';
      } else {
        out += i < count ? "\u2b50" : "\u2606";
      }
    }
    return out;
  }

  function showToast(message, durationMs) {
    var existing = document.querySelector(".gog-toast");
    if (existing) existing.remove();
    var el = document.createElement("div");
    el.className = "gog-toast";
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(function () {
      el.style.transition = "opacity 0.25s ease";
      el.style.opacity = "0";
      setTimeout(function () { el.remove(); }, 260);
    }, durationMs || 2200);
  }


  // opts.narrationAudio (a GOGEngine.Audio instance) + opts.narrationPath gate
  // the overlay's buttons: per project requirement, a stage with outro
  // narration must not let the player proceed (back to map / play again)
  // until that narration finishes. If sound is muted there's nothing to
  // wait on, so the buttons stay enabled.
  function showOverlay(opts) {
    opts = opts || {};
    var plainIcons = document.body.hasAttribute("data-gog-no-emoji");
    var wrap = document.createElement("div");
    wrap.className = "gog-overlay";

    var card = document.createElement("div");
    card.className = "brutal-box gog-overlay-card";
    if (opts.accent) card.style.background = opts.accent;

    var hasNarration = !!(opts.narrationAudio && opts.narrationPath &&
      typeof opts.narrationAudio.playNarration === "function");
    var gateButtons = hasNarration && !opts.narrationAudio.muted;

    var html = "";
    html += '<h2 style="font-size:1.6rem;margin-bottom:10px;">' + (opts.title || "") + "</h2>";
    if (opts.body) {
      html += '<p style="font-size:1.05rem;line-height:1.4;margin:0 0 14px;">' + opts.body + "</p>";
    }
    if (opts.stars != null) {
      html += '<div style="font-size:2rem;letter-spacing:6px;margin-bottom:14px;">' + starsMarkup(opts.stars, 3, plainIcons) + "</div>";
    }
    if (opts.factText) {
      var factIcon = plainIcons ? "" : "\ud83e\udd16 ";
      html += '<div class="brutal-box" style="background:var(--gog-cream);padding:14px 16px;margin-bottom:18px;border-radius:14px;">' +
        '<div style="font-family:var(--gog-font-hand);font-size:1.3rem;line-height:1.3;">' + factIcon + opts.factText + "</div></div>";
    }
    html += '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">';
    if (opts.secondaryLabel) {
      html += '<button class="brutal-btn ghost" data-role="secondary"' + (gateButtons ? " disabled" : "") + '>' + opts.secondaryLabel + "</button>";
    }
    if (opts.primaryLabel) {
      html += '<button class="brutal-btn" data-role="primary"' + (gateButtons ? " disabled" : "") + '>' + opts.primaryLabel + "</button>";
    }
    html += "</div>";

    card.innerHTML = html;
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    if (opts.stars >= 1 && !opts.noConfetti) confettiRain();    // every win gets the confetti rain

    var primaryBtn = card.querySelector('[data-role="primary"]');
    var secondaryBtn = card.querySelector('[data-role="secondary"]');
    if (primaryBtn && opts.onPrimary) primaryBtn.addEventListener("click", opts.onPrimary);
    if (secondaryBtn && opts.onSecondary) secondaryBtn.addEventListener("click", opts.onSecondary);

    // Tap-to-hear for the result / fact text (never plays on its own).
    if (global.GOGVoice && global.GOGVoice.supported && (opts.title || opts.body || opts.factText)) {
      var rowEl = card.lastElementChild;
      if (rowEl) {
        var vb = global.GOGVoice.createButton(function () {
          return [opts.title, opts.body, opts.factText].filter(Boolean).join(". ");
        }, null, plainIcons ? "READ" : undefined);
        rowEl.insertBefore(vb, rowEl.firstChild);
      }
    }

    if (hasNarration) {
      opts.narrationAudio.playNarration(opts.narrationPath, {
        onEnded: function () {
          if (primaryBtn) primaryBtn.disabled = false;
          if (secondaryBtn) secondaryBtn.disabled = false;
        }
      });
    }

    return wrap;
  }

  function closeOverlay(el) {
    if (!el) return;
    el.style.transition = "opacity 0.18s ease";
    el.style.opacity = "0";
    setTimeout(function () { el.remove(); }, 180);
  }

  // A full-screen "meet the guardian" / "thank you" story beat, shared by every
  // stage's pre-game intro and post-game outro. Pauses on the guardian's spoken
  // line (with an animated bobbing avatar) until the player taps through or the
  // auto-dismiss timer fires.
  //
  // When opts.audio + opts.audioPath name a narration clip, per project
  // requirement the stage must not proceed until that narration completes:
  // the Continue button (and the auto-dismiss timer) stays disabled until the
  // clip finishes, or fires immediately if sound is muted / the clip fails to
  // play, so a missing or broken file can never soft-lock the stage.
  //
  // The guardian's line is meant to play on its own as soon as the card opens.
  // Browsers refuse sound before the first tap (direct page load, iOS/Safari),
  // so in that case the button turns into "🔊 Tap to hear <name>" and the line
  // (and the music bed) start on the first tap anywhere. opts.fallbackSpeech
  // lets a guardian with no recorded clip yet (the file 404s) be read aloud in
  // the browser's own voice instead of staying silent; it never replaces a clip
  // that exists.
  function showGuardianBeat(opts) {
    opts = opts || {};
    var wrap = document.createElement("div");
    wrap.className = "gog-overlay gog-guardian-beat";

    var card = document.createElement("div");
    card.className = "brutal-box gog-overlay-card";
    if (opts.accent) card.style.background = opts.accent;

    var hasNarration = !!(opts.audio && opts.audioPath && typeof opts.audio.playNarration === "function");
    var gateContinue = hasNarration && !opts.audio.muted;
    var continueLabel = opts.buttonLabel || "Continue";

    var html = "";
    var avatarHtml = opts.portraitSrc
      ? '<img src="' + opts.portraitSrc + '" alt="" style="width:100%;height:100%;object-fit:contain;">'
      : (opts.emoji || "🦋");
    var avatarStyle = opts.portraitSrc
      ? "width:4.2rem;height:4.2rem;line-height:1;margin:0 auto 8px;"
      : "font-size:4.2rem;line-height:1;margin-bottom:8px;";
    html += '<div class="guideAvatar" style="' + avatarStyle + '">' + avatarHtml + "</div>";
    html += '<h2 style="font-size:1.4rem;margin-bottom:2px;">' + (opts.name || "") + "</h2>";
    if (opts.role) {
      html += '<div style="font-size:0.85rem;opacity:0.7;margin-bottom:14px;">' + opts.role + "</div>";
    }
    html += '<p style="font-family:var(--gog-font-hand);font-size:1.35rem;line-height:1.35;margin:0 0 20px;">“' +
      (opts.line || "") + '”</p>';
    html += '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">';
    html += '<button class="brutal-btn" data-role="continue"' + (gateContinue ? " disabled" : "") + '>' +
      (gateContinue ? "Listening…" : continueLabel) + "</button>";
    html += "</div>";

    card.innerHTML = html;
    wrap.appendChild(card);
    document.body.appendChild(wrap);

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      if (opts.audio && typeof opts.audio.stopIntroBgm === "function") {
        opts.audio.stopIntroBgm();
      }
      if (global.GOGVoice) global.GOGVoice.stop();
      closeOverlay(wrap);
      if (opts.onDone) opts.onDone();
    }

    if (opts.audio && typeof opts.audio.playIntroBgm === "function") {
      opts.audio.playIntroBgm("assets/audio/intro_bgm.mp3");
    }

    var btn = card.querySelector('[data-role="continue"]');

    // While the browser is holding the line back until a tap, this starts it;
    // the button's click then means "play", not "continue".
    var startLine = null;
    function listeningState() {
      startLine = null;
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Listening…";
      }
    }
    function tapToHearState(start) {
      startLine = start;
      if (btn) {
        btn.disabled = false;
        btn.textContent = (opts.tapToHearLabel || "🔊 Tap to hear") + (opts.name ? " " + opts.name : "");
      }
    }

    if (btn) btn.addEventListener("click", function () {
      if (startLine) {
        startLine();
        return;
      }
      if (global.GOGVoice) global.GOGVoice.stop();
      dismiss();
    });

    // Tap-to-hear: the Guardian's line read aloud on demand, for non-readers.
    if (global.GOGVoice && global.GOGVoice.supported && btn && btn.parentNode) {
      btn.parentNode.insertBefore(
        global.GOGVoice.createButton(function () { return (opts.name ? opts.name + " says. " : "") + (opts.line || ""); }, null, opts.voiceButtonLabel),
        btn
      );
    }

    var proceeded = false;
    function readyToProceed() {
      if (proceeded) return;
      proceeded = true;
      startLine = null;
      if (btn) {
        btn.disabled = false;
        btn.textContent = continueLabel;
      }
      if (opts.autoDismissMs) {
        setTimeout(dismiss, opts.autoDismissMs);
      }
    }

    // Stand-in for a clip that hasn't been recorded yet: read the line in the
    // browser's voice. The browser drops speech before the first tap, so in
    // that case wait for the tap first, same as a blocked clip.
    function speakInstead() {
      var voice = global.GOGVoice;
      if (!voice || !voice.supported) {
        readyToProceed();
        return;
      }
      function go() {
        listeningState();
        var safety = setTimeout(readyToProceed, 20000);
        var spoke = voice.speak(opts.line, null, function () {
          clearTimeout(safety);
          readyToProceed();
        });
        if (!spoke) {
          clearTimeout(safety);
          readyToProceed();
        }
      }
      var act = global.navigator && global.navigator.userActivation;
      if (act && !act.hasBeenActive && global.GOGEngine && global.GOGEngine.onNextGesture) {
        var cancel = global.GOGEngine.onNextGesture(go);
        tapToHearState(function () {
          cancel();
          go();
        });
        return;
      }
      go();
    }

    if (hasNarration) {
      opts.audio.playNarration(opts.audioPath, {
        onEnded: function (reason) {
          if (reason === "error" && opts.fallbackSpeech) speakInstead();
          else readyToProceed();
        },
        onBlocked: tapToHearState,
        onResume: listeningState
      });
    } else {
      if (opts.audio && opts.audioPath && typeof opts.audio.playSfxFile === "function") {
        opts.audio.playSfxFile(opts.audioPath);
      }
      readyToProceed();
    }

    return wrap;
  }

  var lastFloatLabelAt = 0;
  // A small floating "+1" / "+seed" style label that drifts up and fades.
  function floatLabel(parentEl, x, y, text, color) {
    if (!parentEl) return;
    var now = performance.now();
    if (now - lastFloatLabelAt < 80) {
      return;
    }
    // Track live labels per parent instead of querySelectorAll on every call.
    var live = parentEl._gogFloats || (parentEl._gogFloats = []);
    if (live.length >= 10) {
      live.shift().remove();
    }
    lastFloatLabelAt = now;

    var el = document.createElement("div");
    el.className = "gog-float-label";
    el.textContent = text;
    el.style.position = "absolute";
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.fontFamily = "var(--gog-font-head)";
    el.style.fontWeight = "700";
    el.style.color = color || "var(--gog-ink)";
    el.style.pointerEvents = "none";
    el.style.transition = "transform 0.7s ease, opacity 0.7s ease";
    el.style.transform = "translate(-50%, 0)";
    el.style.opacity = "1";
    el.style.zIndex = "50";
    parentEl.appendChild(el);
    live.push(el);
    requestAnimationFrame(function () {
      el.style.transform = "translate(-50%, -38px)";
      el.style.opacity = "0";
    });
    setTimeout(function () {
      el.remove();
      var i = live.indexOf(el);
      if (i >= 0) live.splice(i, 1);
    }, 720);
  }

  function say(text) {
    var bubble = document.getElementById('guideText');
    if (!bubble) return;
    bubble.textContent = text;
    restartAnimation(bubble, 'pop');
  }

  function restartAnimation(el, className) {
    if (!el) return;
    if (className) {
      el.classList.remove(className);
    }
    if (typeof el.getAnimations === 'function') {
      var animations = el.getAnimations();
      if (animations && animations.length > 0) {
        animations.forEach(function (anim) {
          anim.cancel();
        });
      }
    } else {
      void el.offsetWidth;
    }
    if (className) {
      el.classList.add(className);
    }
  }

  function confettiAt(x, y, n) {
    var colors = ['#C6FF3D', '#FF3DA6', '#FF9142', '#2D4DE0', '#B79CFF'];
    var frag = document.createDocumentFragment(); // one insert, not n
    for (var i = 0; i < (n || 10); i++) {
      var d = document.createElement('div');
      d.className = 'confetti-bit';
      d.style.left = x + 'px';
      d.style.top = y + 'px';
      d.style.background = colors[i % colors.length];
      var ang = Math.random() * Math.PI * 2;
      var dist = 26 + Math.random() * 44;
      d.style.setProperty('--dx', (Math.cos(ang) * dist) + 'px');
      d.style.setProperty('--dy', (Math.sin(ang) * dist) + 'px');
      d.style.setProperty('--rot', (Math.random() * 360) + 'deg');
      frag.appendChild(d);
      (function (el) {
        setTimeout(function () { el.remove(); }, 650);
      })(d);
    }
    document.body.appendChild(frag);
  }

  // Win celebration: the painted confetti pieces (stages/assets/confetti.png) rain over the whole page for a few
  // seconds. Pointer-transparent, one canvas, removed when done. showOverlay calls it for every win (stars >= 1).
  var CONFETTI_PIECES = [[182, 5, 18, 20], [223, 5, 19, 13], [24, 6, 24, 25], [54, 6, 19, 16], [99, 6, 17, 14], [156, 6, 14, 18], [204, 8, 12, 16], [5, 14, 25, 34],
    [119, 15, 12, 15], [76, 17, 15, 16], [134, 21, 28, 23], [232, 23, 15, 22], [210, 25, 17, 20], [170, 26, 17, 20], [55, 28, 18, 19], [97, 28, 17, 19], [193, 28, 12, 12]];
  var confettiImg = null, confettiBusy = false;
  function confettiRain(count) {
    if (typeof document === 'undefined' || confettiBusy) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!confettiImg) {
      var uiSrc = '';
      var tags = document.getElementsByTagName('script');
      for (var t = 0; t < tags.length; t++) if (/src\/ui\.js(\?|$)/.test(tags[t].src)) uiSrc = tags[t].src;
      confettiImg = new Image();
      confettiImg.src = uiSrc.replace(/src\/ui\.js.*$/, 'stages/assets/confetti.png');
    }
    var img = confettiImg;
    function go() {
      if (confettiBusy || !img.naturalWidth) return;
      confettiBusy = true;
      var cv = document.createElement('canvas'), dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      var w = global.innerWidth, h = global.innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:100000;';
      document.body.appendChild(cv);
      var c = cv.getContext('2d'); c.scale(dpr, dpr);
      var ks = Math.max(0.7, Math.min(1.0, w / 1100)), parts = [];
      for (var i = 0; i < (count || 70); i++) parts.push({
        x: Math.random() * w, y: -Math.random() * h * 0.45 - 10, vy: (90 + Math.random() * 110) * ks, ph: Math.random() * 6,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 7, z: ks * (1 + Math.random() * 0.9),
        k: Math.floor(Math.random() * CONFETTI_PIECES.length)
      });
      var last = performance.now(), born = last;
      (function tick(now) {
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        c.clearRect(0, 0, w, h);
        var alive = 0;
        for (var j = 0; j < parts.length; j++) {
          var p = parts[j]; p.y += p.vy * dt; p.rot += p.vr * dt; p.x += Math.sin(p.y / 30 + p.ph) * 18 * dt;
          if (p.y > h + 30) continue;
          alive++;
          var pc = CONFETTI_PIECES[p.k];
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(Math.cos(p.rot * 0.7) * 0.4 + 0.75, 1);
          c.drawImage(img, pc[0], pc[1], pc[2], pc[3], -pc[2] * p.z / 2, -pc[3] * p.z / 2, pc[2] * p.z, pc[3] * p.z);
          c.restore();
        }
        if (alive && now - born < 9000) requestAnimationFrame(tick);
        else { cv.remove(); confettiBusy = false; }
      })(last);
    }
    if (img.complete) go(); else img.addEventListener('load', go, { once: true });
  }

  var showStageInfoImpl = null; // set below once the stage's cards exist (browser only)

  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn, .brutal-btn, .marker, .iconBtn, .icon-btn');
      if (!btn) return;
      var r = btn.getBoundingClientRect(); // read first, then confettiAt only writes
      confettiAt(r.left + r.width / 2, r.top + r.height / 2, 8);
    }, true);

    var infoCards = null;
    var GUARDIAN_DATA = {
      "stage01": {
        name: "Splash",
        portraitSrc: "assets/sprites/stage01/splash_portrait.png",
        role: "Guardian of the Ocean",
        fact: "Dolphins use echolocation to navigate and hunt! They play a key role in keeping marine ecosystems balanced and healthy.",
        quote: "When we clear the plastic from our waters, we help the ocean breathe and thrive!",
        play: {
          emoji: "🎮",
          goal: "Clean up the reef! Swim into the trash.",
          steps: [
            { icon: "👆", text: "Drag your finger. Splash swims after it.", keys: "Keys: ← → ↑ ↓" },
            { iconSrc: "assets/sprites/stage01/bottel.png", icon: "🧴", text: "Swim into trash to clean it. Catch it before it floats away!" },
            { iconSrc: "assets/sprites/stage01/turtle.png", iconCrop: [4, 2], icon: "🐢", text: "Touch turtles, pearls and stuck fish for a treat!" },
            { iconSrc: "assets/sprites/stage01/purple_fish.png", iconCrop: [4, 2], icon: "🐡", text: "Don't touch the purple puffer fish!" },
            { icon: "🏆", text: "Fill the REEF bar to win!", win: true },
          ]
        }
      },
      "stage02": {
        name: "Ravi",
        portraitSrc: "assets/sprites/stage02/ravi_portrait.png",
        role: "Guardian of the Rainforest",
        fact: "Rainforests are home to more than half of the world's plant and animal species! Trees act as Earth's lungs, absorbing carbon dioxide.",
        quote: "Every tree we grow makes our canopy stronger and shelters my forest friends!",
        play: {
          emoji: "🌱",
          goal: "Grow a big green forest to keep the smog out!",
          steps: [
            { icon: "☁️", text: "Tap a cloud to get saplings." },
            { icon: "🌱", text: "Tap a glowing green ring to plant a tree." },
            { icon: "🌳", text: "Plant trees in a chain from Ravi, on the left. Linked trees stay green!" },
            { icon: "🌫️", text: "Grey smog creeps in from the right. A tall wall of trees stops it!" },
            { icon: "🏆", text: "Fill the CANOPY bar to win!", win: true },
          ]
        }
      },
      "stage03": {
        name: "Buzz",
        portraitSrc: "assets/sprites/stage03/buzz_portrait.png",
        role: "Guardian of the Meadow",
        fact: "Bees pollinate a third of the crops we eat! Without them, many of our favorite fruits and vegetables wouldn't grow.",
        quote: "By planting wildflowers, we keep our meadows buzzing and food chains healthy!",
        play: {
          emoji: "🐝",
          goal: "Help Buzz make the flowers bloom!",
          steps: [
            { icon: "👆", text: "Touch a glowing flower and hold on." },
            { iconSrc: "assets/sprites/stage03/hero.png", icon: "🐝", text: "Slide Buzz to another glowing flower. Then let go!" },
            { icon: "🌸", text: "Both flowers bloom and make yummy fruit for the animals!" },
            { icon: "⏳", text: "Hurry! When the ring runs out, the flower droops." },
            { icon: "🏆", text: "Fill the BLOOMED bar to win!", win: true },
          ]
        }
      },
      "stage04": {
        name: "Penny",
        portraitSrc: "assets/sprites/stage04/penny_portrait.png",
        role: "Guardian of the Ice",
        fact: "Penguins help keep the ocean healthy! They are like little gardeners of the sea. 🌊",
        quote: "When we protect the ice, we help the penguins stay happy and strong!",
        play: {
          emoji: "❄️",
          goal: "Bring all 5 baby penguins to the safe iceberg!",
          steps: [
            { icon: "➡️", text: "Hold ◀ ▶ to walk. Hold ▼ to slide fast.", say: "Hold the left and right buttons to walk. Hold the down button to slide fast.", keys: "Keys: A D or ← →" },
            { icon: "⬆️", text: "Tap ▲ Jump to hop onto the next ice.", say: "Tap the Jump button to hop onto the next ice.", keys: "Key: W or Space" },
            { icon: "🐥", text: "Stand next to a chick. Tap GRAB!", keys: "Key: E" },
            { icon: "💚", text: "Carry the chick to the SAFE iceberg." },
            { icon: "☸️", text: "Ice getting warm? Run to the SPIN VALVE and tap SPIN.", keys: "Key: E" },
            { icon: "🏆", text: "Save all 5 chicks to win!", win: true },
          ]
        }
      },
      "stage05": {
        name: "Breezy",
        portraitSrc: "assets/sprites/stage05/breezy_portrait.png",
        role: "Guardian of the Sky",
        fact: "Wind energy is clean, infinite, and doesn't pollute the air! A single wind turbine can power hundreds of homes.",
        quote: "Harnessing the clean wind keeps our skies clear, fresh, and beautiful for everyone!",
        play: {
          emoji: "⚡",
          goal: "Fly Breezy to the suns and light up the city!",
          steps: [
            { icon: "👆", text: "Slide your finger up and down. Breezy flies!", keys: "Keys: ↑ ↓" },
            { iconSrc: "assets/sprites/stage05/wind-orbit.png", icon: "🌬️", text: "Fly into the blue wind. Breezy sparkles!" },
            { iconSrc: "assets/sprites/stage05/sun-orbit.png", icon: "☀️", text: "Touch a sun while you sparkle. A building lights up!" },
            { icon: "☁️", text: "Grey smoke hurts the sky. Fly through the green gap!" },
            { icon: "🏆", text: "Light every building to win!", win: true },
          ]
        }
      },
      "stage06": {
        name: "Pip",
        portraitSrc: "assets/sprites/stage06/panda_portrait.png",
        emoji: "🐼",
        role: "Guardian of the Bamboo Grove",
        fact: "A healthy habitat has many different plants and animals living together. The more kinds, the stronger the grove!",
        quote: "Every home we heal brings a new friend back to the grove!",
        play: {
          emoji: "🎮",
          goal: "Match tiles to heal the grove and bring animals home!",
          steps: [
            { icon: "👆", text: "Tap a tile. Tap its neighbour to swap.", say: "Tap a tile. Then tap its neighbour to swap." },
            { iconSrc: "assets/sprites/stage06/tile_flower.png", icon: "🌸", text: "Line up 3 that look the same." },
            { iconSrc: "assets/sprites/stage06/tile_rubble.png", icon: "🪨", text: "Match next to grey rubble. It cracks!" },
            { icon: "🏡", text: "Try a new home each time for bonus moves!" },
            { icon: "🏆", text: "Fill the ANIMALS bar to win!", win: true },
          ]
        }
      },
      "stage07": {
        name: "Rio",
        portraitSrc: "assets/sprites/stage07/rio_portrait.png",
        role: "Guardian of the Savanna",
        fact: "Protected reserves give endangered animals a safe place to live and grow. Rangers watch over them from towers!",
        quote: "A quiet path and a patient pause keep my whole family safe!",
        play: {
          portraitSrc: "assets/sprites/stage07/rio_portrait.png",
          goal: "Guide Rio's family to the safe gate!",
          steps: [
            { iconSrc: "assets/sprites/stage07/rio_portrait.png", text: "Drag from the water to the gate." },
            { iconSrc: "assets/sprites/stage07/tower.png", text: "Tap Tower, then tap grass. See safe times!", say: "Tap the tower button, then tap a grass patch. A tower shows the safe times." },
            { iconSrc: "assets/sprites/stage07/straight_path.png", text: "Tap GO. The family walks your path.", say: "Tap the Go button. The family walks your path." },
            { iconSrc: "assets/sprites/stage07/rio_calf.png", text: "Hold WAIT near a fire or stop zone.", say: "Hold the wait button near a fire or stop zone." },
            { iconSrc: "assets/sprites/stage07/gate_opening.png", text: "Reach the SAFE gate to win!", win: true },
          ]
        }
      },
      "stage09": {
        name: "Zara",
        emoji: "🦓",
        role: "Guardian of the River Delta",
        noHelp: true,
        fact: "Water moves in a cycle: rain fills rivers, the Sun lifts it back to the clouds, and it falls again!",
        quote: "Every drop has a journey. Let's guide the rain home!",
        play: {
          emoji: "🎮",
          goal: "Guide the rain to every thirsty spot!",
          steps: [
            { iconSrc: "assets/sprites/stage09/cloud.png", icon: "🌧️", text: "Rain falls from the cloud." },
            { icon: "👆", text: "Tap a pipe to turn it." },
            { icon: "💧", text: "Join the pipes. Stop the drips!" },
            { icon: "🌱", text: "Water every plant and the pond." },
            { icon: "☀️", text: "Tap CALL THE SUN to win!", say: "Tap the call the sun button to win.", win: true },
          ]
        }
      },
      "stage10": {
        name: "Sol",
        emoji: "🦁",
        portraitSrc: "assets/sprites/stage10/sol_portrait.png",
        role: "Guardian of the Heart of Gaia",
        fact: "Everything in nature is connected. Caring for one part helps them all!",
        quote: "One fix is never enough. Look after it all, together!",
        play: {
          emoji: "🎮",
          portraitSrc: "assets/sprites/stage10/sol_portrait.png",
          goal: "Catch what helps Gaia and zap the smog!",
          steps: [
            { iconSrc: "assets/sprites/stage10/item_water.png", iconCrop: [4, 1], icon: "🥤", text: "Things fall toward each button." },
            { iconSrc: "assets/sprites/stage10/btn_plant.png", icon: "👆", text: "Tap the button as it lands.", say: "Tap the button right when the thing lands on it." },
            { iconSrc: "assets/sprites/stage10/fx_zap.png", icon: "🌫️", text: "Grey smog? Tap to zap it!" },
            { iconSrc: "assets/sprites/stage10/sol_portrait.png", icon: "🦁", text: "Full ROAR bar? Tap Sol!" },
            { iconSrc: "assets/sprites/stage10/ui_crown.png", icon: "🏆", text: "Fill the CHARGE bar to win!", win: true },
          ]
        }
      },
      "stage08": {
        name: "Ollie",
        emoji: "🦧",
        role: "Guardian of the Palm Forest",
        noHelp: true,                       // no replayable lesson on this stage, so no "tap the help button" line
        fact: "Many snacks, soaps and treats hide palm oil. Choosing forest-friendly products helps keep rainforests standing!",
        quote: "Small choices at the market add up to whole forests!",
        play: {
          emoji: "🎮",
          goal: "Sort the products to wake Ollie's forest!",
          steps: [
            { icon: "🍪", text: "Look at the product on the belt." },
            { icon: "🍎", text: "Fresh or eco? Tap KIND to forests.", say: "Fresh or eco friendly? Tap the kind to forests bin.", keys: "Keys: → or D" },
            { icon: "🍩", text: "Packaged treat? Tap HARMS forests.", say: "A packaged treat? Tap the harms forests bin.", keys: "Keys: ← or A" },
            { icon: "🌳", text: "Every right sort plants a tree!" },
            { icon: "🏆", text: "Plant all the trees to win!", win: true },
          ]
        }
      }
    };

    function initGuardianCard() {
      var canvasFrame = document.getElementById("canvasFrame");
      if (!canvasFrame) return;

      // Detect stage ID from URL path
      var filename = window.location.pathname.split("/").pop();
      var stageId = "";
      if (filename.indexOf("stage01") !== -1) stageId = "stage01";
      else if (filename.indexOf("stage02") !== -1) stageId = "stage02";
      else if (filename.indexOf("stage03") !== -1) stageId = "stage03";
      else if (filename.indexOf("stage04") !== -1) stageId = "stage04";
      else if (filename.indexOf("stage05") !== -1) stageId = "stage05";
      else if (filename.indexOf("stage06") !== -1) stageId = "stage06";
      else if (filename.indexOf("stage07") !== -1) stageId = "stage07";
      else if (filename.indexOf("stage08") !== -1) stageId = "stage08";
      else if (filename.indexOf("stage09") !== -1) stageId = "stage09";
      else if (filename.indexOf("stage10") !== -1) stageId = "stage10";

      if (!stageId || !GUARDIAN_DATA[stageId]) return;

      var data = GUARDIAN_DATA[stageId];

      // Create flex wrapper gog-stage-layout
      var wrapper = document.createElement("div");
      wrapper.className = "gog-stage-layout";
      // Opt-in per stage (<body data-gog-info-popup>): on phones the cards are
      // hidden and opened from a HUD button as a pop-up (see showStageInfo).
      if (document.body.hasAttribute("data-gog-info-popup")) {
        wrapper.classList.add("gog-info-popup-mode");
      }

      // Insert wrapper before canvasFrame, then move canvasFrame inside it
      canvasFrame.parentNode.insertBefore(wrapper, canvasFrame);
      wrapper.appendChild(canvasFrame);

      // Create the Guardian Card element
      var card = document.createElement("section");
      card.className = "gog-guardian-card theme-stage01 for-" + stageId;

      function mascotMarkup(src, emoji) {
        return src
          ? '<img src="' + src + '" alt="" style="width:100%;height:100%;object-fit:contain;">'
          : emoji;
      }

      var html = "";
      html += '<div class="card-inner">';
      html += '  <div class="mascot-box">';
      html += '    <div class="mascot-circle">' + mascotMarkup(data.portraitSrc, data.emoji) + '</div>';
      html += '    <h3>' + data.name + '</h3>';
      html += '    <p class="role-text">' + data.role + '</p>';
      html += '  </div>';
      html += '  <div style="width:100%;">';
      html += '    <h2>Did you know?</h2>';
      html += '    <div class="fact-box">';
      html += '      <p style="margin:0;">' + data.fact + '</p>';
      html += '    </div>';
      html += '    <div class="quote-box">';
      html += '      <p style="margin:0;"><strong>' + data.name + ' says:</strong> "' + data.quote + '"</p>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';

      card.innerHTML = html;

      // Create the How to Play Card element
      var playCard = document.createElement("section");
      playCard.className = "gog-play-card theme-stage01 for-" + stageId;

      var playHtml = "";
      playHtml += '<div class="card-inner">';
      playHtml += '  <div class="mascot-box">';
      playHtml += '    <div class="mascot-circle">' + mascotMarkup(data.play.portraitSrc || data.portraitSrc, data.play.emoji) + '</div>';
      playHtml += '    <h3>How to Play</h3>';
      playHtml += '    <p class="role-text">Game Guide</p>';
      playHtml += '  </div>';
      playHtml += '  <div style="width:100%;">';
      playHtml += '    <h2>Your Goal</h2>';
      playHtml += '    <div class="fact-box play-goal">';
      playHtml += '      <p style="margin:0;">' + data.play.goal + '</p>';
      playHtml += '    </div>';
      // One tiny step per row: a big picture on the left, one short sentence on
      // the right, so a child who can't read yet can still follow the pictures.
      playHtml += '    <ol class="quote-box play-steps">';
      data.play.steps.forEach(function (step) {
        playHtml += '<li class="play-step' + (step.win ? ' win' : '') + '">';
        playHtml += '<span class="play-step-icon" aria-hidden="true">' +
          (step.iconSrc
            ? (step.iconCrop
              // spritesheet: show only the first frame (iconCrop = [cols, rows])
              ? '<span style="display:block;width:100%;height:100%;overflow:hidden;position:relative;"><img src="' + step.iconSrc + '" alt="" style="position:absolute;left:0;top:50%;width:' + step.iconCrop[0] * 100 + '%;max-width:none;max-height:none;transform:translateY(-' + 50 / step.iconCrop[1] + '%);"></span>'
              : '<img src="' + step.iconSrc + '" alt="">')
            : step.icon) + '</span>';
        playHtml += '<span class="play-step-text">' + step.text;
        if (step.keys) playHtml += '<small class="play-keys">' + step.keys + '</small>';
        playHtml += '</span></li>';
      });
      playHtml += '    </ol>';
      playHtml += '  </div>';
      playHtml += '</div>';

      playCard.innerHTML = playHtml;

      // Tap-to-hear buttons so kids who can't read yet can listen instead.
      if (global.GOGVoice && global.GOGVoice.supported) {
        var factInner = card.querySelector(".card-inner");
        if (factInner) {
          factInner.appendChild(global.GOGVoice.createButton(function () {
            return "Did you know? " + data.fact + " " + data.name + " says. " + data.quote;
          }, "gog-card-voice", data.voiceButtonLabel));
        }
        var playInner = playCard.querySelector(".card-inner");
        if (playInner) {
          playInner.appendChild(global.GOGVoice.createButton(function () {
            return "Your goal. " + data.play.goal + " " + data.play.steps.map(function (s) { return s.say || s.text; }).join(" ");
          }, "gog-card-voice", data.voiceButtonLabel));
        }
      }

      // Add cards to the wrapper
      wrapper.insertBefore(card, canvasFrame);
      wrapper.appendChild(playCard);

      infoCards = { card: card, playCard: playCard, plainIcons: data.plainIcons, voiceButtonLabel: data.voiceButtonLabel };

      // Help opens the "How to play" tab, Tips the "Did you know?" tab.
      [["infoBtn", "play"], ["tipsBtn", "fact"]].forEach(function (pair) {
        var btn = document.getElementById(pair[0]);
        if (!btn) return;
        btn.addEventListener("click", function () {
          btn.blur(); // so Space / Enter in the game can't re-open the pop-up
          showStageInfo({ tab: pair[1] });
        });
      });
    }

    // Pop-up with the stage's "How to play" and "Did you know?" cards, as two
    // tabs. Reuses clones of the cards built by initGuardianCard, so the content
    // stays defined in one place (GUARDIAN_DATA). opts.onOpen / opts.onClose let
    // the stage pause and resume its game around the pop-up.
    function showStageInfo(opts) {
      opts = opts || {};
      if (!infoCards) return null;
      if (document.querySelector(".gog-info-modal")) return null;

      var wrap = document.createElement("div");
      wrap.className = "gog-overlay gog-info-modal";

      var box = document.createElement("div");
      box.className = "brutal-box gog-info-box";
      var tabPlay = infoCards.plainIcons ? "How to play" : "🎮 How to play";
      var tabFact = infoCards.plainIcons ? "Did you know?" : "💡 Did you know?";
      box.innerHTML =
        '<div class="gog-info-tabs">' +
        '<button class="brutal-btn" data-tab="play">' + tabPlay + '</button>' +
        '<button class="brutal-btn" data-tab="fact">' + tabFact + '</button>' +
        "</div>" +
        '<div class="gog-info-body"></div>' +
        '<button class="brutal-btn" data-role="close">Got it!</button>';

      var body = box.querySelector(".gog-info-body");
      var panes = {
        play: infoCards.playCard.cloneNode(true),
        fact: infoCards.card.cloneNode(true)
      };
      body.appendChild(panes.play);
      body.appendChild(panes.fact);

      function selectTab(name) {
        Object.keys(panes).forEach(function (k) {
          panes[k].style.display = k === name ? "" : "none";
        });
        box.querySelectorAll("[data-tab]").forEach(function (b) {
          var on = b.getAttribute("data-tab") === name;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        body.scrollTop = 0;
      }
      box.querySelectorAll("[data-tab]").forEach(function (b) {
        b.addEventListener("click", function () { selectTab(b.getAttribute("data-tab")); });
      });
      selectTab(opts.tab === "fact" ? "fact" : "play");

      var closed = false;
      function close() {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKey);
        closeOverlay(wrap);
        GOGUi.paused = false;
        if (opts.onClose) setTimeout(opts.onClose, 0);
      }
      function onKey(e) { if (e.key === "Escape") close(); }
      document.addEventListener("keydown", onKey);
      box.querySelector('[data-role="close"]').addEventListener("click", close);
      wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });

      wrap.appendChild(box);
      document.body.appendChild(wrap);
      GOGUi.paused = true; // stages skip their update while this is set
      if (opts.onOpen) opts.onOpen();
      return wrap;
    }
    showStageInfoImpl = showStageInfo;

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initGuardianCard);
    } else {
      initGuardianCard();
    }
  }

  global.GOGUi = {
    starsMarkup: starsMarkup,
    showToast: showToast,
    showOverlay: showOverlay,
    closeOverlay: closeOverlay,
    showGuardianBeat: showGuardianBeat,
    paused: false, // true while the info pop-up is open: skip update AND draw work
    setText: setText,
    setStyle: setStyle,
    setClass: setClass,
    showStageInfo: function (opts) { return showStageInfoImpl ? showStageInfoImpl(opts) : null; },
    floatLabel: floatLabel,
    say: say,
    confettiAt: confettiAt,
    confettiRain: confettiRain,
    restartAnimation: restartAnimation
  };
})(window);
