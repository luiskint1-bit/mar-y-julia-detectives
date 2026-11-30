
window.GameInvestigation = {
  discoveredClues: [],
  examinedRooms: [],
  get storageKey() { return "lhd_evidence_" + (window.GameCase?.current?.id || "fallback"); },

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || "null");
      if (saved && Array.isArray(saved.discoveredClues) && Array.isArray(saved.examinedRooms)) {
        this.discoveredClues = saved.discoveredClues;
        this.examinedRooms = saved.examinedRooms;
      }
    } catch (_) {}
  },

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify({discoveredClues:this.discoveredClues, examinedRooms:this.examinedRooms})); } catch (_) {}
  },

  examineRoom(roomId) {
    const room = window.GameMansion.getRoom(roomId);

    if (!room) {
      return null;
    }

    if (!this.examinedRooms.includes(roomId)) {
      this.examinedRooms.push(roomId);
    }

    const newClues = [];

    room.clues.forEach((clue, index) => {
      const clueId = `${roomId}-${index}`;

      if (!this.discoveredClues.some((item) => item.id === clueId)) {
        const discovered = {
          id: clueId,
          roomId,
          roomName: room.name,
          text: clue
        };

        this.discoveredClues.push(discovered);
        newClues.push(discovered);
      }
    });

    this.save();

    return {
      room,
      newClues,
      allClues: [...this.discoveredClues]
    };
  },

  getClues() {
    return [...this.discoveredClues];
  },

  getProgress() {
    const totalRooms = window.GameMansion.rooms.length;

    return {
      roomsExamined: this.examinedRooms.length,
      totalRooms,
      cluesFound: this.discoveredClues.length,
      completion:
        totalRooms === 0
          ? 0
          : Math.round((this.examinedRooms.length / totalRooms) * 100)
    };
  },

  reset() {
    this.discoveredClues = [];
    this.examinedRooms = [];
    this.save();
  }
};

window.GameInvestigation.load();
