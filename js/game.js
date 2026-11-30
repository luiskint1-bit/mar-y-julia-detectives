(() => {
  "use strict";
  const screen = document.getElementById("screen");
  if (!screen) return;
  const exitButton = document.getElementById("exit-game");
  if (exitButton) {
    document.addEventListener("game:entered", () => { exitButton.hidden = false; });
    exitButton.addEventListener("click", () => {
      const leave = window.confirm("¿Queréis salir del juego y abandonar esta página? El progreso guardado se conservará.");
      if (!leave) return;
      saveGameProgress();
      // Intentar cerrar la pestaña; el navegador puede bloquearlo si la abrió el usuario.
      window.close();
      window.setTimeout(() => {
        if (window.closed) return;
        screen.removeAttribute("aria-busy");
        screen.classList.remove("is-ready");
        screen.innerHTML = `
          <section class="case-story-screen exit-game-screen" role="status" aria-live="polite">
            <p class="case-number">LUNA NEGRA STUDIOS</p>
            <h1>Investigación finalizada</h1>
            <p class="intro">La partida se ha guardado. Ya puedes cerrar esta pestaña para salir del juego.</p>
            <div class="game-actions">
              <button class="button button-primary" type="button" data-action="close-game-tab">CERRAR PESTAÑA</button>
            </div>
          </section>`;
        requestAnimationFrame(() => screen.classList.add("is-ready"));
        const closeTabButton = screen.querySelector('[data-action="close-game-tab"]');
        closeTabButton?.addEventListener("click", () => {
          window.close();
          if (!window.closed) {
            closeTabButton.textContent = "CIERRA ESTA PESTAÑA DESDE EL NAVEGADOR";
            closeTabButton.disabled = true;
          }
        });
      }, 150);
    });
  }

  let introductionIndex = 0;
  let caseIntroductionIndex = 0;
  let currentRoomId = "entrance";
  let introTimer = null;
  let currentView = "intro";
  let currentSuspectId = null;
  let restoringSave = false;
  const saveKey = () => "lhd_game_save_" + (window.GameCase?.current?.id || "fallback");

  function saveGameProgress() {
    if (restoringSave || ["resume", "intro", "intro-transition", "case-transition", "arrival-scene"].includes(currentView)) return;
    const form = screen.querySelector("#resolution-form");
    const answers = {};
    if (form) new FormData(form).forEach((value, key) => { answers[key] = value; });
    const state = { version: 1, caseId: window.GameCase?.current?.id, view: currentView, roomId: currentRoomId, suspectId: currentSuspectId, introductionIndex, caseIntroductionIndex, answers, updatedAt: Date.now() };
    try { localStorage.setItem(saveKey(), JSON.stringify(state)); } catch (_) {}
  }

  function getSavedProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey()) || "null");
      return saved && saved.version === 1 && saved.caseId === window.GameCase?.current?.id ? saved : null;
    } catch (_) { return null; }
  }

  function renderResumePrompt(saved) {
    currentView = "resume";
    screen.classList.remove("is-ready");
    screen.removeAttribute("aria-busy");
    if (saved) {
      screen.innerHTML = `<section class="case-story-screen"><p class="case-number">PARTIDA GUARDADA · CASO ${escapeHTML(window.GameCase.current.code)}</p><h1>¿Cómo queréis continuar?</h1><p class="intro">Hay una investigación guardada. Podéis retomarla o generar un caso distinto; una acusación formal incorrecta tendrá consecuencias.</p><div class="game-actions"><button class="button button-primary" type="button" data-action="resume-game">CONTINUAR PARTIDA</button><button class="button" type="button" data-action="start-new-local-game">EMPEZAR OTRO CASO</button></div></section>`;
    } else {
      screen.innerHTML = `<section class="case-story-screen"><p class="case-number">NUEVO EXPEDIENTE · CASO ${escapeHTML(window.GameCase.current.code)}</p><h1>Preparad la investigación</h1><p class="intro">Cada caso se genera de nuevo: cambian el culpable, el móvil, la salida, las horas y las pistas. Si queréis jugar este mismo caso en otro móvil, abrid el mismo enlace o usad el código ${escapeHTML(window.GameCase.current.code)}.</p><div class="game-actions"><button class="button button-primary" type="button" data-action="start-current-case">COMENZAR INVESTIGACIÓN</button><button class="button" type="button" data-action="start-new-local-game">ELEGIR OTRO CASO</button></div></section>`;
    }
    requestAnimationFrame(() => { screen.removeAttribute("aria-busy"); screen.classList.add("is-ready"); });
  }

  function renderCaseChoice() {
    renderResumePrompt(null);
  }
  function restoreGameProgress(saved) {
    if (!saved) return renderIntroduction();
    restoringSave = true;
    currentRoomId = saved.roomId || "entrance";
    currentSuspectId = saved.suspectId || null;
    introductionIndex = Number(saved.introductionIndex || 0);
    caseIntroductionIndex = Number(saved.caseIntroductionIndex || 0);
    const view = saved.view;
    if (view === "room") renderRoom(currentRoomId);
    else if (view === "investigation") renderInvestigation(currentRoomId);
    else if (view === "dossier") renderDossier();
    else if (view === "suspects") renderSuspects();
    else if (view === "interrogation" && currentSuspectId) renderInterrogation(currentSuspectId);
    else if (view === "resolution") {
      renderResolution();
      const form = screen.querySelector("#resolution-form");
      if (form && saved.answers) Object.entries(saved.answers).forEach(([key, value]) => { const field = form.elements.namedItem(key); if (field) field.value = value; });
    }
    else if (view === "tutorial") renderTutorial();
    else if (view === "case-intro") renderCaseIntroduction();
    else renderMansion();
    restoringSave = false;
    saveGameProgress();
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function revealScreenAfterAssets(container, selector) {
    const image = container.querySelector(selector);
    const reveal = () => {
      if (!container.contains(image)) return;
      container.removeAttribute("aria-busy");
      container.classList.add("is-ready");
      const scene = container.querySelector(".cinematic-scene, .map-screen, .guest-bedroom-investigation");
      if (scene) scene.classList.add("screen-content-fade-in");
    };
    container.classList.remove("is-ready");
    container.setAttribute("aria-busy", "true");
    if (!image) { requestAnimationFrame(reveal); return; }
    if (image.complete && image.naturalWidth > 0) {
      if (image.decode) image.decode().catch(() => {}).then(reveal);
      else reveal();
    } else {
      image.addEventListener("load", reveal, {once:true});
      image.addEventListener("error", reveal, {once:true});
    }
  }

  function renderIntroduction() {
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    currentView = "intro";
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    const scenes = window.GameStory.getIntroduction(window.GameCase.current);
    const scene = scenes[introductionIndex];
    screen.innerHTML = `
      <section class="cinematic-scene" aria-label="Introducción, escena ${introductionIndex + 1} de ${scenes.length}">
        <img class="cinematic-image" src="${escapeHTML(scene.image)}" alt="${escapeHTML(scene.alt)}" fetchpriority="high">
        <div class="cinematic-controls cinematic-controls-below">

          ${introductionIndex < 2 ? "" : `<button class="button button-primary" type="button" data-action="next-intro">${escapeHTML(scene.button)}</button>`}
        </div>
      </section>`;
    const sceneImage = screen.querySelector(".cinematic-image");
    const revealScene = () => { if (!screen.contains(sceneImage)) return; screen.removeAttribute("aria-busy"); screen.classList.add("is-ready"); const sceneNode = screen.querySelector(".cinematic-scene"); if (sceneNode) sceneNode.classList.add("scene-fade-in"); };
    if (sceneImage.complete && sceneImage.naturalWidth > 0) {
      if (sceneImage.decode) sceneImage.decode().catch(() => {}).then(revealScene);
      else revealScene();
    } else {
      sceneImage.addEventListener("load", revealScene, { once: true });
      sceneImage.addEventListener("error", revealScene, { once: true });
    }
    if (introductionIndex > 0 && introductionIndex < 2) {
      introTimer = setTimeout(() => {
        const sceneNode = screen.querySelector(".cinematic-scene");
        if (sceneNode && currentView === "intro" && introductionIndex < 2) sceneNode.classList.add("scene-fade-out");
        introTimer = setTimeout(() => {
          introTimer = null;
          if (currentView === "intro" && introductionIndex < 2) {
            // La segunda escena debe avanzar a la tercera imagen de la introducción.
            // La selección de partida se realiza después de mostrar esta secuencia.
            introductionIndex++;
            renderIntroduction();
          }
        }, 1000);
      }, 4000);
    }
  }

  function renderNewCaseCurtain() {
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    currentView = "case-transition";
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    screen.innerHTML = `
      <section class="cinematic-scene new-case-curtain" aria-label="Comienza un nuevo caso">
        <img class="cinematic-image" src="/images/nuevo-caso.png?v=2" alt="Cortinilla cinematográfica: nuevo caso" fetchpriority="high">
      </section>`;
    const image = screen.querySelector(".cinematic-image");
    let advanced = false;
    const advance = () => {
      if (advanced || !screen.contains(image) || currentView !== "case-transition") return;
      advanced = true;
      screen.removeAttribute("aria-busy");
      screen.classList.add("is-ready");
      const scene = screen.querySelector(".new-case-curtain");
      if (scene) scene.classList.add("scene-fade-in");
      introTimer = setTimeout(() => {
        const currentScene = screen.querySelector(".new-case-curtain");
        if (currentView !== "case-transition" || !currentScene) return;
        currentScene.classList.remove("scene-fade-in");
        currentScene.classList.add("scene-fade-out");
        introTimer = setTimeout(() => {
          introTimer = null;
          if (currentView !== "case-transition") return;
          window.GameCase.newCase();
        }, 1000);
      }, 2500);
    };
    if (image.complete && image.naturalWidth > 0) {
      if (image.decode) image.decode().catch(() => {}).then(advance);
      else advance();
    } else {
      image.addEventListener("load", advance, {once:true});
      // Si la imagen no carga, no bloqueamos el juego: continuamos tras un breve intervalo.
      image.addEventListener("error", () => { if (currentView !== "case-transition") return; const fallback = screen.querySelector(".new-case-curtain"); if (fallback) fallback.innerHTML = '<div class="new-case-image-fallback"><p class="case-number">MAR Y JULIA, DETECTIVES</p><h1>NUEVO CASO</h1></div>'; advance(); }, {once:true});
    }
  }

  function renderCaseIntroduction() {
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    currentView = "case-intro";
    const scenes = window.GameStory.getCaseIntroduction(window.GameCase.current);
    const scene = scenes[caseIntroductionIndex];
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    screen.innerHTML = `
      <section class="case-story-screen case-story-fade">
        <p class="case-number">EXPEDIENTE DE LA MANSIÓN · ${String(caseIntroductionIndex + 1).padStart(2, "0")} / ${String(scenes.length).padStart(2, "0")}</p>
        <h1>${escapeHTML(scene.title)}</h1>
        <p class="intro case-story-text">${escapeHTML(scene.text)}</p>
        <div class="game-actions"><button class="button button-primary" type="button" data-action="next-case-story">${caseIntroductionIndex === scenes.length - 1 ? "ENTRAR EN LA MANSIÓN" : "CONTINUAR"}</button></div>
      </section>`;
    requestAnimationFrame(() => {
      screen.removeAttribute("aria-busy");
      screen.classList.add("is-ready");
    });
  }

  function renderTutorial() {
    currentView = "tutorial";
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    screen.innerHTML = `
      <section class="tutorial-screen" aria-labelledby="tutorial-title">
        <p class="case-number">ANTES DE EMPEZAR</p>
        <h1 id="tutorial-title">Las reglas de la investigación</h1>
        <p class="tutorial-lead">Toda persona oculta algo. Toda prueba cuenta una historia. Pero no todas las historias son ciertas.</p>
        <div class="tutorial-steps">
          <article class="tutorial-step"><span class="tutorial-number">01</span><div><h2>Explora la mansión</h2><p>Entra en las distintas estancias y examina los escenarios con atención.</p></div></article>
          <article class="tutorial-step"><span class="tutorial-number">02</span><div><h2>Reúne las pruebas</h2><p>Busca objetos e indicios. Consulta el expediente para recordar lo que descubras.</p></div></article>
          <article class="tutorial-step"><span class="tutorial-number">03</span><div><h2>Interroga a los sospechosos</h2><p>Escucha sus versiones y contrasta sus respuestas con las pruebas encontradas.</p></div></article>
          <article class="tutorial-step"><span class="tutorial-number">04</span><div><h2>Resuelve el caso</h2><p>Deduce quién lo hizo, por qué y cómo. Una acusación necesita pruebas.</p></div></article>
        </div>
        <p class="tutorial-motto">OBSERVA · CONTRASTA · DEDUCE</p>
        <div class="game-actions"><button class="button button-primary" type="button" data-action="start-tutorial">COMENZAR LA INVESTIGACIÓN</button></div>
      </section>`;
    requestAnimationFrame(() => {
      screen.removeAttribute("aria-busy");
      screen.classList.add("is-ready");
    });
  }

  function renderArrivalScene() {
    currentView = "arrival-scene";
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    screen.innerHTML = `
      <section class="cinematic-scene arrival-scene" aria-label="Mar y Julia llegan a la entrada de la mansión">
        <img class="cinematic-image" src="images/hermanos-entrada-mansion.png" alt="Mar, Julia y Yuri, su perro, investigan la entrada de la mansión" fetchpriority="high">
      </section>`;
    const image = screen.querySelector(".cinematic-image");
    const reveal = () => {
      if (!screen.contains(image) || currentView !== "arrival-scene") return;
      screen.removeAttribute("aria-busy");
      screen.classList.add("is-ready");
      const scene = screen.querySelector(".arrival-scene");
      if (scene) scene.classList.add("scene-fade-in");
      // La escena permanece visible 2 segundos y después se desvanece hacia el plano.
      introTimer = setTimeout(() => {
        const currentScene = screen.querySelector(".arrival-scene");
        if (currentView !== "arrival-scene" || !currentScene) return;
        currentScene.classList.remove("scene-fade-in");
        currentScene.classList.add("scene-fade-out");
        introTimer = setTimeout(() => {
          introTimer = null;
          if (currentView !== "arrival-scene") return;
          screen.classList.remove("is-ready");
          screen.setAttribute("aria-busy", "true");
          renderMansion();
        }, 1000);
      }, 3000);
    };
    if (image.complete && image.naturalWidth > 0) {
      if (image.decode) image.decode().catch(() => {}).then(reveal);
      else reveal();
    } else {
      image.addEventListener("load", reveal, {once:true});
      image.addEventListener("error", reveal, {once:true});
    }
  }

  // Descarga y decodifica las imágenes de las estancias en segundo plano.
  // Así, al abrir una estancia por primera vez, la pantalla no tiene que esperar
  // a que empiece la descarga de su ilustración. Se ejecuta una sola vez por sesión.
  let roomImagesPreloadStarted = false;
  function preloadRoomImages() {
    if (roomImagesPreloadStarted) return;
    roomImagesPreloadStarted = true;
    const images = [...new Set((window.GameMansion?.rooms || []).map(room => room.image).filter(Boolean))];
    const preload = () => {
      images.forEach((src, index) => {
        const warmImage = new Image();
        warmImage.decoding = "async";
        warmImage.fetchPriority = "low";
        // Pequeño escalonado para no competir con el plano ni bloquear la interfaz.
        setTimeout(() => {
          warmImage.src = src;
          if (warmImage.decode) warmImage.decode().catch(() => {});
        }, index * 180);
      });
    };
    if ("requestIdleCallback" in window) window.requestIdleCallback(preload, { timeout: 1800 });
    else setTimeout(preload, 900);
  }

  function renderMansion() {
    currentView = "map";
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    document.dispatchEvent(new Event("game:entered"));
    const rooms = window.GameMansion.rooms;
    // Zonas calibradas para images/mansion-map-final.png.
    // Coordenadas porcentuales respecto al lienzo completo de la imagen,
    // que conserva su proporción al adaptarse a escritorio y móvil.
    const positions = {
      dining:   [13, 19, 20, 17],
      kitchen:  [13, 46, 17, 17],
      library:  [40, 16, 20, 14],
      living:   [69, 22, 18, 17],
      games:    [73, 46, 17, 17],
      guest:    [12, 69, 22, 17],
      study:    [69, 69, 19, 18],
      entrance: [42, 79, 19, 14]
    };
    const hotspots = rooms.map(room => {
      const p = positions[room.id];
      const here = currentRoomId === room.id;
      return `<button type="button" class="map-hotspot ${here ? "map-hotspot-current" : ""}" data-move-room="${escapeHTML(room.id)}" style="left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%" aria-label="Entrar en ${escapeHTML(room.name)}" title="${escapeHTML(room.name)}"><span></span></button>`;
    }).join("");
    const progress = window.GameInvestigation.getProgress();
    screen.innerHTML = `
      <section class="map-screen">
        <div class="map-heading"><div class="brand">MAR Y JULIA, DETECTIVES</div><p class="case-number">${escapeHTML(window.GameStory.caseNumber)} · CASO ${escapeHTML(window.GameCase.current.code)}</p><h1>La mansión del misterio</h1><p class="map-instruction">Tocad una estancia del plano para entrar.</p></div>
        <div class="map-image-wrap map-interactive"><img class="map-image" src="images/mansion-map-final.png" alt="Plano interactivo de la mansión"><div class="map-hotspots">${hotspots}</div></div>
        <section class="selected-room-panel" aria-live="polite">
          <p class="case-number">ESTANCIA SELECCIONADA</p>
          <h2>${escapeHTML(window.GameMansion.getRoom(currentRoomId)?.name || "Entrada")}</h2>
          <p>${escapeHTML(window.GameMansion.getRoom(currentRoomId)?.description || "")}</p>
          <div class="room-bottom-actions">
            <button class="button button-primary" type="button" data-action="investigate-room">INVESTIGAR</button>
            <button class="button" type="button" data-action="open-dossier">EXPEDIENTE</button>
            <button class="button" type="button" data-action="open-suspects">SOSPECHOSOS</button>
          </div>
        </section>
        <p class="progress-text">Habitaciones investigadas: ${progress.roomsExamined}/${progress.totalRooms} · Pistas: ${progress.cluesFound}</p>
      </section>`;
    revealScreenAfterAssets(screen, ".map-image");
    preloadRoomImages();
  }

  function getRoomEntryText(room) {
    const variants = {
      dining: [
        "El comedor parece detenido en mitad de una conversación. Mirad la posición de los cubiertos y preguntad quién se sentó por última vez a la mesa.",
        "El silencio de la estancia resulta extraño: una silla no está alineada con las demás y una copa rompe la simetría de la mesa. ¿Descuido o señal?",
        "La cena dejó más preguntas que platos vacíos. Antes de sacar conclusiones, fijaos en qué objetos parecen haber sido movidos recientemente."
      ],
      kitchen: [
        "El aire conserva un leve olor a café y productos de limpieza. Observad la encimera: aquí, las rutinas pueden ayudar a reconstruir los minutos perdidos.",
        "Todo parece ordenado con demasiada rapidez. Buscad diferencias entre lo que se ha limpiado y lo que alguien olvidó recoger.",
        "La cocina sigue siendo un lugar de trabajo, pero hoy cada utensilio puede servir para comprobar una versión. No confundáis presencia con culpabilidad."
      ],
      library: [
        "El polvo cubre casi todos los lomos, salvo una pequeña zona que parece haber sido tocada hace poco. Examinadla sin alterar el resto.",
        "En la biblioteca, el silencio invita a pasar por alto los detalles. Una página marcada o un libro desplazado pueden ayudar a fijar una hora.",
        "Los estantes parecen intactos a primera vista. Comparad la posición de los volúmenes y buscad algo que no encaje con el orden habitual."
      ],
      living: [
        "La chimenea aún desprende calor y la butaca mira hacia la ventana. Alguien pudo esperar aquí, observar el exterior o intentar distraer la atención.",
        "El salón parece acogedor, pero hay pequeños indicios de una presencia reciente. Reconstruid qué podía verse desde cada asiento.",
        "La estancia conserva el rastro de una velada interrumpida. Pensad qué detalles confirmarían que alguien estuvo aquí a la hora que asegura."
      ],
      games: [
        "La sala de juegos parece abandonada en mitad de una partida. Revisad el suelo y los rincones antes de decidir si el desorden es casual.",
        "Una pieza fuera de su sitio puede indicar una interrupción, aunque no explica quién la provocó. Buscad algo que permita establecer cuándo ocurrió.",
        "Aquí, el movimiento de los objetos puede contar una historia distinta de la que relatan los presentes. Examinad la mesa y sus alrededores."
      ],
      guest: [
        "La habitación está casi ordenada, pero no transmite la calma de un huésped que se ha instalado sin prisa. Observad la maleta y lo que falta.",
        "Hay señales de que alguien pudo preparar sus cosas con urgencia. Eso no demuestra que llegara a marcharse: buscad una segunda confirmación.",
        "El dormitorio guarda una pregunta sencilla: ¿se estaba preparando una salida o alguien quiso que pareciera así? No os quedéis con la primera explicación."
      ],
      study: [
        "El despacho concentra papeles, horarios y decisiones privadas. Revisad las anotaciones en su contexto: una hora escrita no siempre demuestra que algo sucediera.",
        "Un cajón mal cerrado llama la atención, pero lo importante es distinguir entre un documento olvidado y uno que alguien buscó deliberadamente.",
        "La mesa parece el centro de varios asuntos pendientes. Buscad fechas y horas que puedan compararse con las coartadas."
      ],
      entrance: [
        "La lluvia ha dejado el suelo resbaladizo y las marcas se mezclan cerca de la puerta. Mirad su dirección y recordad que una huella aislada no identifica a nadie.",
        "El vestíbulo conecta la casa con el exterior. Cualquier rastro debe leerse teniendo en cuenta la tormenta y el tránsito de quienes entraron.",
        "La entrada parece ofrecer una respuesta fácil, pero el agua puede deformar las pistas. Buscad detalles que permitan confirmar cuándo se hicieron las marcas."
      ]
    };
    const choices = variants[room.id] || [room.description];
    // El texto narrativo queda fijado para esta combinación caso/estancia.
    // Volver a entrar no cambia arbitrariamente la descripción.
    const seed = String(window.GameCase?.current?.id || "case") + "|" + room.id;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    return choices[hash % choices.length];
  }

  function renderRoom(roomId) {
    const room = window.GameMansion.getRoom(roomId);
    if (!room) return renderMansion();
    currentRoomId = roomId;
    currentView = "room";
    const examined = window.GameInvestigation.examinedRooms.includes(roomId);
    screen.innerHTML = `
      <section class="room-screen">
        <button class="map-return-link" type="button" data-action="back-to-map">← VOLVER AL PLANO</button>
        <p class="case-number">ESTANCIA ACTUAL</p>
        <h1>${escapeHTML(room.name)}</h1>
        <p class="intro">${escapeHTML(getRoomEntryText(room))}</p>
        <p class="room-status">${examined ? "Esta estancia ya ha sido investigada." : "Observad la estancia y buscad cualquier detalle sospechoso."}</p>
        <div class="room-bottom-actions">
          <button class="button button-primary" type="button" data-action="investigate-room">INVESTIGAR</button>
          <button class="button" type="button" data-action="open-dossier">EXPEDIENTE</button>
        </div>
      </section>`;
  }

  function renderInvestigation(roomId) {
    const result = window.GameInvestigation.examineRoom(roomId || currentRoomId);
    if (!result) return renderRoom(currentRoomId);
    currentView = "investigation";
    screen.classList.remove("is-ready");
    screen.setAttribute("aria-busy", "true");
    const cluesHTML = result.newClues.length
      ? result.newClues.map(clue => `<li><strong>Nueva pista</strong><p>${escapeHTML(clue.text)}</p></li>`).join("")
      : "<li>Ya habéis examinado esta estancia y registrado sus pistas.</li>";
    if ((roomId || currentRoomId) === "guest") {
      screen.innerHTML = `
        <section class="guest-bedroom-investigation">
          <button class="map-return-link" type="button" data-action="back-to-map">← VOLVER AL PLANO</button>
          <p class="case-number">DORMITORIO DE INVITADOS · INVESTIGACIÓN</p>
          <h1>${escapeHTML(result.room.name)}</h1>
          <div class="guest-bedroom-image-wrap"><img class="guest-bedroom-image" src="${escapeHTML(result.room.image || "images/dormitorio-invitados.png")}" alt="Dormitorio de invitados de la mansión"></div>
          <section class="evidence-panel"><h2>Hallazgos</h2><ul class="clue-list">${cluesHTML}</ul></section>
          <div class="game-actions"><button class="button button-primary" type="button" data-action="back-to-map">VOLVER AL PLANO</button><button class="button" type="button" data-action="open-dossier">EXPEDIENTE</button></div>
        </section>`;
      revealScreenAfterAssets(screen, ".guest-bedroom-image");
      return;
    }
    screen.innerHTML = `
      <section class="investigation-screen room-investigation-screen">
        <button class="map-return-link" type="button" data-action="back-to-room">← VOLVER A LA ESTANCIA</button>
        <p class="case-number">INFORME DE INVESTIGACIÓN</p>
        <h1>${escapeHTML(result.room.name)}</h1>
        <div class="room-investigation-image-wrap"><img class="room-investigation-image" src="${escapeHTML(result.room.image || "")}" alt="${escapeHTML(result.room.name)} de la mansión" loading="eager"></div>
        <section class="evidence-panel"><h2>Hallazgos</h2><ul class="clue-list">${cluesHTML}</ul></section>
        <div class="game-actions"><button class="button button-primary" type="button" data-action="back-to-map">VOLVER AL PLANO</button><button class="button" type="button" data-action="open-dossier">EXPEDIENTE</button></div>
      </section>`;
    revealScreenAfterAssets(screen, ".room-investigation-image");
  }

  function renderDossier() {
    currentView = "dossier";
    screen.innerHTML = window.GameDossier.render();
  }

  function renderSuspects() {
    currentView = "suspects";
    const portraits = {
      "Álvaro Montes": "images/Alvaro-Montes.png",
      "Clara Valdés": "images/Clara-Valdes.png",
      "Mateo Roldán": "images/Mateo-Roldan.png",
      "Elena Cruz": "images/Elena-Cruz.png",
      "Bruno Salvat": "images/Bruno-Salvat.png"
    };
    const cards = window.GameSuspects.suspects.map(s => {
      const portrait = portraits[s.name];
      const avatar = portrait
        ? `<img class="suspect-catalog-portrait" src="${portrait}" alt="Retrato de ${escapeHTML(s.name)}" loading="lazy">`
        : `<span class="suspect-monogram suspect-catalog-monogram">${escapeHTML(s.initials)}</span>`;
      return `<button class="suspect-catalog-card" type="button" data-suspect="${s.id}" aria-label="Interrogar a ${escapeHTML(s.name)}">
        ${avatar}
        <span class="suspect-catalog-copy"><strong>${escapeHTML(s.name)}</strong><small>${escapeHTML(s.role)}</small><span class="suspect-catalog-action">VER FICHA <span aria-hidden="true">↗</span></span></span>
      </button>`;
    }).join("");
    screen.innerHTML = `<section class="suspects-screen"><button class="map-return-link" type="button" data-action="back-to-map">← VOLVER AL PLANO</button><p class="case-number">EXPEDIENTE DE LA MANSIÓN · PERSONAS DE INTERÉS</p><h1>Galería de sospechosos</h1><p class="intro">Elegid un retrato para abrir su ficha e iniciar el interrogatorio.</p><div class="suspect-catalog">${cards}</div><div class="game-actions"><button class="button" type="button" data-action="open-dossier">EXPEDIENTE DE PRUEBAS</button><button class="button button-primary" type="button" data-action="resolve-case">RESOLVER EL CASO</button></div></section>`;
  }
  function renderInterrogation(id) {
    currentSuspectId = id;
    currentView = "interrogation";
    const s = window.GameSuspects.suspects.find(x => x.id === id);
    if (!s) return renderSuspects();
    const asked = window.GameSuspects.getState().asked[id] || [];
    const questions = s.questions.map(q => `<button class="question-button" type="button" data-question="${q.id}" data-suspect-id="${id}" ${asked.includes(q.id) ? "disabled" : ""}>${escapeHTML(q.text)}${asked.includes(q.id) ? " · PREGUNTADO" : ""}</button>`).join("");
    const clues = window.GameInvestigation.getClues();
    const options = clues.length === 0 ? "" : `<option value="">Elegir una prueba para presentar</option>` + clues.map(c => `<option value="${c.id}">${escapeHTML(c.roomName)} — ${escapeHTML(c.text)}</option>`).join("");
    screen.innerHTML = `<section class="interrogation-screen"><button class="map-return-link" type="button" data-action="open-suspects">← TODOS LOS SOSPECHOSOS</button><p class="case-number">INTERROGATORIO · EXPEDIENTE DE LA MANSIÓN</p><div class="suspect-profile">${({ "Álvaro Montes":"images/Alvaro-Montes.png", "Clara Valdés":"images/Clara-Valdes.png", "Mateo Roldán":"images/Mateo-Roldan.png", "Elena Cruz":"images/Elena-Cruz.png", "Bruno Salvat":"images/Bruno-Salvat.png" })[s.name] ? `<img class="suspect-portrait suspect-portrait-large" src="${({ "Álvaro Montes":"images/Alvaro-Montes.png", "Clara Valdés":"images/Clara-Valdes.png", "Mateo Roldán":"images/Mateo-Roldan.png", "Elena Cruz":"images/Elena-Cruz.png", "Bruno Salvat":"images/Bruno-Salvat.png" })[s.name]}" alt="Retrato de ${escapeHTML(s.name)}" fetchpriority="high">` : `<div class="suspect-monogram suspect-monogram-large">${escapeHTML(s.initials)}</div>`}<div><h1>${escapeHTML(s.name)}</h1><p class="suspect-role">${escapeHTML(s.role)}</p></div></div><section class="evidence-panel"><h2>Relación con el propietario</h2><p>${escapeHTML(s.relation)}</p><h2>Motivo posible</h2><p>${escapeHTML(s.motive)}</p><h2>Coartada declarada</h2><p>${escapeHTML(s.alibi)}</p></section><h2>Preguntas</h2><div class="question-list">${questions}</div><section class="evidence-panel"><h2>Presentar una prueba</h2><p>Solo podéis presentar pistas que ya hayáis encontrado.</p>${options ? `<div class="present-evidence-row"><select id="evidence-select" aria-label="Seleccionar prueba">${options}</select><button class="button button-primary" type="button" data-action="present-evidence" data-suspect-id="${id}">PRESENTAR</button></div>` : "<p class=\"empty-evidence\">Todavía no hay pruebas. Investigad las estancias.</p>"}</section><div id="interrogation-response" class="interrogation-response" aria-live="polite"><p>Realizad preguntas y contrastad las respuestas con las pruebas.</p></div><div class="game-actions"><button class="button" type="button" data-action="open-suspects">OTRO SOSPECHOSO</button><button class="button" type="button" data-action="open-dossier">VER EXPEDIENTE</button></div></section>`;
  }

  function renderResolution() {
    currentView = "resolution";
    if (window.GameSuspects.getState().solved) {
      screen.innerHTML = `
        <section class="resolution-screen case-closed-screen">
          <p class="case-number">EXPEDIENTE DE LA MANSIÓN · CERRADO</p>
          <h1>Caso resuelto</h1>
          <p class="case-correct">Habéis identificado correctamente al responsable.</p>
          <p class="case-number">PUNTUACIÓN FINAL · ${Number(window.GameSuspects.getState().finalScore || 0).toLocaleString("es-ES")} PUNTOS · ACUSACIONES FORMALES: ${Number(window.GameSuspects.getState().formalAttempts || 0)}</p>
          <section class="evidence-panel">
            <h2>La reconstrucción de los hechos</h2>
            ${window.GameSuspects.summary().map(t => `<p>${escapeHTML(t)}</p>`).join("")}
            <p>Las piezas encajan. La investigación queda documentada para su entrega a las autoridades.</p>
          </section>
          <div class="game-actions">
            <button class="button button-primary" type="button" data-action="open-dossier">REVISAR EL EXPEDIENTE FINAL</button>
            <button class="button" type="button" data-action="back-to-map">VOLVER A LA MANSIÓN</button>
            <button class="button" type="button" data-action="open-suspects">VOLVER A LOS SOSPECHOSOS</button>
            <button class="button" type="button" data-action="new-case">INICIAR NUEVO CASO</button>
          </div>
        </section>`;
      return;
    }
    const d = window.GameDossier.build();
    const options = window.GameSuspects.suspects.map(s => `<option value="${s.id}">${escapeHTML(s.name)} — ${escapeHTML(s.role)}</option>`).join("");
    screen.innerHTML = `<section class="resolution-screen"><p class="case-number">${escapeHTML(window.GameStory.caseNumber)}</p><h1>Resolución del caso</h1><p class="intro">Formulad una teoría y respaldadla con las pruebas recopiladas.</p><div class="dossier-stats"><p>Habitaciones examinadas:<strong>${d.roomsExamined}/${d.totalRooms}</strong></p><p>Pistas registradas:<strong>${d.cluesFound}</strong></p></div><form id="resolution-form" class="resolution-form"><label for="answer-suspect">1. ¿Quién es responsable?</label><select id="answer-suspect" name="suspect" required><option value="">Elegir sospechoso</option>${options}</select><label for="answer-motive">2. ¿Cuál era el motivo principal?</label><select id="answer-motive" name="motive" required><option value="">Elegir motivo</option>${Object.entries(window.GameCase.motives).map(([id,m]) => `<option value="${id}">${escapeHTML(m.label)}</option>`).join("")}</select><label for="answer-method">3. ¿Por dónde salió el propietario de la casa?</label><select id="answer-method" name="method" required><option value="">Elegir salida</option>${Object.entries(window.GameCase.methods).map(([id,m]) => `<option value="${id}">${escapeHTML(m.label)}</option>`).join("")}</select><label for="answer-evidence">4. ¿Qué prueba demuestra que mintió sobre dónde estaba?</label><select id="answer-evidence" name="evidence" required><option value="">Elegir prueba</option>${window.GameInvestigation.getClues().map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.roomName)} — ${escapeHTML(c.text)}</option>`).join("")}</select><label for="answer-corroboration">5. ¿Qué segunda prueba, de otra fuente, lo confirma?</label><select id="answer-corroboration" name="corroboration" required><option value="">Elegir prueba</option>${window.GameInvestigation.getClues().map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.roomName)} — ${escapeHTML(c.text)}</option>`).join("")}</select><div class="game-actions"><button class="button button-primary" type="submit">PRESENTAR ACUSACIÓN FORMAL</button><button class="button" type="button" data-action="save-hypothesis">GUARDAR HIPÓTESIS PROVISIONAL</button></div></form><div id="resolution-result" class="interrogation-response" aria-live="polite"></div><div class="game-actions"><button class="button" type="button" data-action="open-suspects">VOLVER A LOS SOSPECHOSOS</button><button class="button" type="button" data-action="back-to-map">VOLVER A INVESTIGAR</button><button class="button" type="button" data-action="open-dossier">REVISAR LAS PRUEBAS</button></div></section>`;
    const provisional = window.GameSuspects.getState().provisional;
    if (provisional && provisional.answers) {
      const form = screen.querySelector("#resolution-form");
      if (form) Object.entries(provisional.answers).forEach(([key,value]) => { const field=form.elements.namedItem(key); if(field) field.value=value; });
    }
  }
  screen.addEventListener("click", event => {
    // La primera imagen (Luna Negra Studios) requiere un toque: ese gesto habilita el audio.
    if (currentView === "intro" && introductionIndex === 0 && !event.target.closest("[data-action]")) {
      if (introTimer) { clearTimeout(introTimer); introTimer = null; }
      document.dispatchEvent(new Event("game:start-music"));
      currentView = "intro-transition";
      document.body.classList.add("game-starting");
      screen.classList.remove("is-ready");
      introTimer = setTimeout(() => {
        introTimer = null;
        introductionIndex = 1;
        document.body.classList.remove("game-starting");
        renderIntroduction();
      }, 2000);
      return;
    }
    const hypothesisButton = event.target.closest('[data-action="save-hypothesis"]');
    if (hypothesisButton) {
      const form = screen.querySelector("#resolution-form");
      if (!form) return;
      const fd = new FormData(form);
      const answers = Object.fromEntries(["suspect","motive","method","evidence","corroboration"].map(key => [key, String(fd.get(key) || "")]));
      const result = window.GameSuspects.recordHypothesis(answers);
      const box = screen.querySelector("#resolution-result");
      if (box) box.innerHTML = `<p>${escapeHTML(result.message)}</p>`;
      saveGameProgress();
      return;
    }
    const startCurrentCaseButton = event.target.closest('[data-action="start-current-case"]');
    if (startCurrentCaseButton) {
      caseIntroductionIndex = 0;
      renderCaseIntroduction();
      return;
    }
    const resumeButton = event.target.closest("[data-action=\"resume-game\"]");
    if (resumeButton) { restoreGameProgress(getSavedProgress()); return; }
    const newLocalButton = event.target.closest("[data-action=\"start-new-local-game\"]");
    if (newLocalButton) { renderNewCaseCurtain(); return; }
    const suspectCard = event.target.closest("[data-suspect]");
    if (suspectCard) { currentSuspectId = suspectCard.dataset.suspect; renderInterrogation(currentSuspectId); saveGameProgress(); return; }
    const question = event.target.closest("[data-question]");
    if (question) { const answer = window.GameSuspects.ask(question.dataset.suspectId, question.dataset.question); const box = screen.querySelector("#interrogation-response"); if (box && answer) box.innerHTML = `<p>${escapeHTML(answer)}</p>`; question.disabled = true; question.textContent += " · PREGUNTADO"; return; }
    const present = event.target.closest('[data-action="present-evidence"]');
    if (present) { const result = window.GameSuspects.present(present.dataset.suspectId, screen.querySelector("#evidence-select")?.value); const box = screen.querySelector("#interrogation-response"); if (box) box.innerHTML = `<p>${escapeHTML(result.message)}</p>${result.contradiction ? "<p class=\"contradiction-flag\">CONTRADICCIÓN DETECTADA</p>" : ""}`; return; }
    const hotspot = event.target.closest("[data-move-room]");
    if (hotspot) { currentRoomId = hotspot.dataset.moveRoom; renderMansion(); return; }
    if (event.target.closest("#resolution-form")) return;
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    if (action === "new-case") { renderNewCaseCurtain(); return; }
    if (introTimer && currentView !== "intro" && currentView !== "case-transition" && !screen.querySelector(".guest-bedroom-fade-out")) {
      clearTimeout(introTimer);
      introTimer = null;
    }
    if (currentView === "investigation" && currentRoomId === "guest" && (action === "back-to-map" || action === "open-dossier")) {
      const bedroom = screen.querySelector(".guest-bedroom-investigation");
      if (bedroom && !bedroom.classList.contains("guest-bedroom-fade-out")) {
        event.preventDefault();
        bedroom.classList.remove("guest-bedroom-fade-in");
        bedroom.classList.add("guest-bedroom-fade-out");
        introTimer = setTimeout(() => {
          introTimer = null;
          if (action === "open-dossier") renderDossier();
          else renderMansion();
        }, 650);
        return;
      }
    }
    if (action === "next-intro") {
      if (introTimer) { clearTimeout(introTimer); introTimer = null; }
      if (introductionIndex < window.GameStory.introduction.length - 1) {
        introductionIndex++;
        renderIntroduction();
      } else {
        // La tercera imagen se muestra antes de ofrecer continuar o empezar otro caso.
        renderResumePrompt(getSavedProgress());
      }
    } else if (action === "next-case-story") {
      if (currentView !== "case-intro") return;
      const storyScreen = screen.querySelector(".case-story-screen");
      if (storyScreen) storyScreen.classList.add("case-story-fade-out");
      currentView = "case-transition";
      introTimer = setTimeout(() => {
        introTimer = null;
        screen.classList.remove("is-ready");
        screen.setAttribute("aria-busy", "true");
        if (caseIntroductionIndex < window.GameStory.caseIntroduction.length - 1) {
          caseIntroductionIndex++;
          renderCaseIntroduction();
        } else {
          renderTutorial();
        }
      }, 1000);
    } else if (action === "start-tutorial") renderArrivalScene();
    else if (action === "open-suspects") renderSuspects();
    else if (action === "back-to-map" || action === "back-to-mansion") renderMansion();
    else if (action === "back-to-room") renderRoom(currentRoomId);
    else if (action === "investigate-room") renderInvestigation(currentRoomId);
    else if (action === "open-dossier") renderDossier();
    else if (action === "resolve-case") renderResolution();
  });

  screen.addEventListener("input", () => saveGameProgress());
  screen.addEventListener("change", () => saveGameProgress());
  const saveObserver = new MutationObserver(() => saveGameProgress());
  saveObserver.observe(screen, { childList: true, subtree: true });

  screen.addEventListener("submit", event => {
    if (event.target.id !== "resolution-form") return;
    event.preventDefault();
    const fd = new FormData(event.target);
    const result = window.GameSuspects.evaluate({suspect:fd.get("suspect"),motive:fd.get("motive"),method:fd.get("method"),evidence:fd.get("evidence"),corroboration:fd.get("corroboration")});
    const box = screen.querySelector("#resolution-result");
    if (box) box.innerHTML = `<p class="${result.correct ? "case-correct" : "case-incorrect"}">${escapeHTML(result.message)}</p>${result.penalty ? `<p>Penalización acumulada: −${result.penalty} puntos.</p>` : ""}${result.correct ? `<p>Puntuación final: ${result.finalScore} puntos.</p><div class="game-actions"><button class="button button-primary" type="button" data-action="resolve-case">VER LA RECONSTRUCCIÓN</button></div>` : ""}`;
  });

  // Un caso nuevo debe abrir directamente su relato, sin repetir las pantallas de marca.
  // La marca es de un solo uso y solo se activa al elegir explícitamente otro caso.
  document.body.classList.remove("game-starting");
  let startDirectlyAtCaseStory = false;
  try {
    startDirectlyAtCaseStory = sessionStorage.getItem("lhd_start_at_case_intro_v1") === "1";
    if (startDirectlyAtCaseStory) sessionStorage.removeItem("lhd_start_at_case_intro_v1");
  } catch (_) {}
  if (startDirectlyAtCaseStory) {
    introductionIndex = 2;
    caseIntroductionIndex = 0;
    renderCaseIntroduction();
  } else {
    renderIntroduction();
  }
})();