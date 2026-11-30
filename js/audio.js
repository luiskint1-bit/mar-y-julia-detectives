(() => {
  "use strict";
  const mainAudio = document.getElementById("background-music");
  const investigationAudio = document.getElementById("investigation-music");
  const toggle = document.getElementById("music-toggle");
  if (!mainAudio || !investigationAudio || !toggle) return;

  const MAIN_VOLUME = 0.45;
  const INVESTIGATION_VOLUME = 0.42;
  let userMuted = false;
  let hasStarted = false;
  let enteredMansion = false;
  let activeTrack = mainAudio;

  [mainAudio, investigationAudio].forEach((audio) => {
    audio.loop = true;
    audio.preload = "none";
    audio.playsInline = true;
    audio.volume = 0;
  });
  mainAudio.volume = MAIN_VOLUME;
  investigationAudio.volume = 0;
  investigationAudio.pause();
  toggle.hidden = true;

  function updateButton(playing) {
    const audible = playing && !userMuted && !activeTrack.muted;
    toggle.setAttribute("aria-pressed", String(audible));
    toggle.setAttribute("aria-label", audible ? "Silenciar música" : "Activar música");
    toggle.title = audible ? "Silenciar música" : "Activar música";
    toggle.innerHTML = audible
      ? '<svg class="music-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m22 9-6 6m0-6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
      : '<svg class="music-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 8.5a5 5 0 0 1 0 7m2.5-9.5a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  }

  async function playTrack(audio) {
    if (userMuted) return false;
    try {
      audio.muted = false;
      await audio.play();
      hasStarted = true;
      updateButton(true);
      return true;
    } catch (error) {
      updateButton(false);
      return false;
    }
  }

  function stopFade() {
  }

  async function crossfadeToInvestigation() {
    if (enteredMansion) return;
    enteredMansion = true;
    // Cambio limpio de banda sonora: detener la música de introducción antes
    // de iniciar la música de investigación, sin solapamiento ni fundido cruzado.
    mainAudio.pause();
    mainAudio.currentTime = 0;
    mainAudio.volume = 0;
    activeTrack = investigationAudio;

    if (userMuted) {
      investigationAudio.pause();
      investigationAudio.currentTime = 0;
      investigationAudio.volume = 0;
      updateButton(false);
      return;
    }

    investigationAudio.pause();
    investigationAudio.currentTime = 0;
    investigationAudio.volume = INVESTIGATION_VOLUME;
    const started = await playTrack(investigationAudio);
    if (!started) {
      investigationAudio.volume = 0;
      updateButton(false);
    }
  }

  document.addEventListener("game:start-music", async () => {
    userMuted = false;
    const target = enteredMansion ? investigationAudio : mainAudio;
    activeTrack = target;
    if (!enteredMansion) mainAudio.volume = MAIN_VOLUME;
    else investigationAudio.volume = INVESTIGATION_VOLUME;
    await playTrack(target);
  });

  // La reproducción audible se inicia con el gesto de la primera pantalla.
  mainAudio.volume = MAIN_VOLUME;
  mainAudio.play().then(() => {
    hasStarted = true;
    updateButton(true);
  }).catch(() => updateButton(false));

  const retryOnInteraction = () => {
    if (!userMuted && activeTrack.paused) {
      playTrack(activeTrack);
    }
  };
  ["pointerdown", "touchstart", "keydown"].forEach((eventName) => {
    document.addEventListener(eventName, retryOnInteraction, { passive: true });
  });

  document.addEventListener("game:entered", () => {
    toggle.hidden = false;
    if (!hasStarted && !userMuted) playTrack(activeTrack);
    updateButton(!activeTrack.paused);
    crossfadeToInvestigation();
  });

  toggle.addEventListener("click", async () => {
    if (!activeTrack.paused && !userMuted && !activeTrack.muted) {
      userMuted = true;
      mainAudio.pause();
      investigationAudio.pause();
      updateButton(false);
      return;
    }
    userMuted = false;
    activeTrack.muted = false;
    await playTrack(activeTrack);
    if (enteredMansion) {
      investigationAudio.volume = INVESTIGATION_VOLUME;
      mainAudio.pause();
      mainAudio.volume = 0;
    } else {
      mainAudio.volume = MAIN_VOLUME;
    }
    updateButton(!activeTrack.paused);
  });

  [mainAudio, investigationAudio].forEach((audio) => {
    audio.addEventListener("play", () => {
      hasStarted = true;
      updateButton(true);
    });
    audio.addEventListener("pause", () => updateButton(false));
    audio.addEventListener("error", () => {
      updateButton(false);
      toggle.title = "No se ha podido cargar el archivo de música";
    });
  });
  updateButton(false);
})();