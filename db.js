const DB_KEY = "cardio-app-data-v1";

const defaultState = {
  activities: [],
  settings: {
    commuteDistanceKm: 15,
    maintenanceParts: [
      {
        id: crypto.randomUUID(),
        name: "Kettenwachs",
        sport: "roadbike",
        tracking: "km",
        interval: 300,
        startValue: 0,
        resetDate: today()
      },
      {
        id: crypto.randomUUID(),
        name: "Kette",
        sport: "roadbike",
        tracking: "km",
        interval: 3000,
        startValue: 0,
        resetDate: today()
      },
      {
        id: crypto.randomUUID(),
        name: "Bremsbeläge",
        sport: "roadbike",
        tracking: "km",
        interval: 2000,
        startValue: 0,
        resetDate: today()
      },
      {
        id: crypto.randomUUID(),
        name: "Kassette",
        sport: "roadbike",
        tracking: "km",
        interval: 6000,
        startValue: 0,
        resetDate: today()
      },
      {
        id: crypto.randomUUID(),
        name: "Mäntel",
        sport: "roadbike",
        tracking: "km",
        interval: 2500,
        startValue: 0,
        resetDate: today()
      },
      {
        id: crypto.randomUUID(),
        name: "Laufschuhe",
        sport: "running",
        tracking: "km",
        interval: 800,
        startValue: 0,
        resetDate: today()
      },
      {
        id: crypto.randomUUID(),
        name: "Felle",
        sport: "skitour",
        tracking: "sessions",
        interval: 4,
        startValue: 0,
        resetDate: today()
      }
    ]
  }
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function loadState() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return structuredClone(defaultState);

    const parsed = JSON.parse(raw);

    return {
      activities: parsed.activities || [],
      settings: {
        commuteDistanceKm: parsed.settings?.commuteDistanceKm ?? 15,
        maintenanceParts:
          parsed.settings?.maintenanceParts?.length > 0
            ? parsed.settings.maintenanceParts
            : structuredClone(defaultState.settings.maintenanceParts)
      }
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState(state) {
  localStorage.setItem(DB_KEY, JSON.stringify(state));
}

function exportState(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cardio-backup-${today()}.json`;
  link.click();

  URL.revokeObjectURL(url);
}

function importStateFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);

        if (!imported.activities || !imported.settings) {
          reject(new Error("Ungültiges Backup"));
          return;
        }

        resolve(imported);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = reject;
    reader.readAsText(file);
  });
}