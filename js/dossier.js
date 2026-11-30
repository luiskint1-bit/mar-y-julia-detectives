
window.GameDossier = {
  build() {
    const clues = window.GameInvestigation.getClues();
    const progress = window.GameInvestigation.getProgress();

    return {
      title: window.GameStory.title,
      caseNumber: window.GameStory.caseNumber,
      roomsExamined: progress.roomsExamined,
      totalRooms: progress.totalRooms,
      cluesFound: clues.length,
      completion: progress.completion,
      clues
    };
  },

  render() {
    const dossier = this.build();

    const clueList = dossier.clues.length
      ? dossier.clues
          .map(
            (clue) => `
              <li class="clue-entry">
                <strong>${this.escapeHTML(clue.roomName)}</strong>
                <p>${this.escapeHTML(clue.text)}</p>
              </li>
            `
          )
          .join("")
      : "<li>Aún no se han descubierto pistas.</li>";

    return `
      <section class="screen dossier-screen">
        <p class="case-number">${this.escapeHTML(dossier.caseNumber)}</p>
        <h1>Expediente de investigación</h1>
        <p class="intro">
          ${this.escapeHTML(dossier.title)}
        </p>

        <div class="dossier-stats">
          <p>Habitaciones examinadas:
            <strong>${dossier.roomsExamined}/${dossier.totalRooms}</strong>
          </p>
          <p>Pistas registradas:
            <strong>${dossier.cluesFound}</strong>
          </p>
          <p>Investigación completada:
            <strong>${dossier.completion}%</strong>
          </p>
        </div>

        <h2>Pruebas recopiladas</h2>
        <ul class="clue-list">${clueList}</ul>

        <div class="dossier-actions">
          <button class="button" type="button" data-action="open-suspects">INTERROGAR SOSPECHOSOS</button>
          <button
            class="button button-primary"
            type="button"
            data-action="back-to-mansion"
          >
            VOLVER A LA MANSIÓN
          </button>
          <button
            class="button button-primary"
            type="button"
            data-action="resolve-case"
          >
            RESOLVER EL CASO
          </button>
        </div>
      </section>
    `;
  },

  escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return entities[character];
    });
  }
};
