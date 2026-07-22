(function () {
  "use strict";

  const STORAGE_KEY = "cardio-app-v7";

  const SPORTS = {
    roadbike: {
      label: "Rennrad",
      emoji: "🚴",
      color: "#2563eb",
      elevation: true,
      pace: false
    },
    hiking: {
      label: "Wandern",
      emoji: "🥾",
      color: "#16a34a",
      elevation: true,
      pace: false
    },
    skitour: {
      label: "Skitour",
      emoji: "⛷️",
      color: "#0ea5e9",
      elevation: true,
      pace: false
    },
    running: {
      label: "Laufen",
      emoji: "🏃",
      color: "#f97316",
      elevation: false,
      pace: true
    },
    commute: {
      label: "Pendeln",
      emoji: "🚆",
      color: "#7c3aed",
      elevation: false,
      pace: false
    }
  };

  let state = loadState();
  let activeRange = "6";
  let editingActivityId = null;
  let editingPartId = null;
  let draggedSportKey = null;
  let draggedPartId = null;

  const el = {};

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    bindEvents();

    el.activityDate.value = today();
    el.partResetDate.value = today();
    el.commuteDistance.value = state.settings.commuteDistanceKm;

    updateActivityFormVisibility();
    renderAll();
  }

  function cacheElements() {
    el.dueBadge = document.getElementById("dueBadge");

    el.activityForm = document.getElementById("activityForm");
    el.activityFormTitle = document.getElementById("activityFormTitle");
    el.activitySport = document.getElementById("activitySport");
    el.activityDate = document.getElementById("activityDate");
    el.activityKm = document.getElementById("activityKm");
    el.activityElevation = document.getElementById("activityElevation");
    el.activityPace = document.getElementById("activityPace");
    el.kmWrap = document.getElementById("kmWrap");
    el.elevationWrap = document.getElementById("elevationWrap");
    el.paceWrap = document.getElementById("paceWrap");
    el.commuteInfo = document.getElementById("commuteInfo");
    el.saveActivityBtn = document.getElementById("saveActivityBtn");
    el.cancelEditBtn = document.getElementById("cancelEditBtn");

    el.maintenanceList = document.getElementById("maintenanceList");
    el.activityList = document.getElementById("activityList");
    el.kpiContainer = document.getElementById("kpiContainer");

    el.commuteDistance = document.getElementById("commuteDistance");
    el.saveSettingsBtn = document.getElementById("saveSettingsBtn");

    el.partForm = document.getElementById("partForm");
    el.partFormTitle = document.getElementById("partFormTitle");
    el.partName = document.getElementById("partName");
    el.partSport = document.getElementById("partSport");
    el.partTracking = document.getElementById("partTracking");
    el.partInterval = document.getElementById("partInterval");
    el.partStartValue = document.getElementById("partStartValue");
    el.partResetDate = document.getElementById("partResetDate");
    el.savePartBtn = document.getElementById("savePartBtn");
    el.cancelPartEditBtn = document.getElementById("cancelPartEditBtn");
    el.partsList = document.getElementById("partsList");

    el.exportBtn = document.getElementById("exportBtn");
    el.importInput = document.getElementById("importInput");
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        showView(button.dataset.view);
      });
    });

    document.querySelectorAll(".range-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        document.querySelectorAll(".range-btn").forEach(function (btn) {
          btn.classList.remove("active");
        });

        button.classList.add("active");
        activeRange = button.dataset.range;
        renderKpis();
      });
    });

    el.activitySport.addEventListener("change", updateActivityFormVisibility);
    el.activityForm.addEventListener("submit", saveActivityFromForm);
    el.cancelEditBtn.addEventListener("click", cancelActivityEdit);

    el.saveSettingsBtn.addEventListener("click", saveSettings);

    el.partForm.addEventListener("submit", savePartFromForm);
    el.cancelPartEditBtn.addEventListener("click", cancelPartEdit);

    el.maintenanceList.addEventListener("click", function (event) {
      const resetButton = event.target.closest("[data-reset-part]");
      if (!resetButton) return;

      resetMaintenancePart(resetButton.dataset.resetPart);
    });

    el.maintenanceList.addEventListener("dragstart", handleMaintenanceDragStart);
    el.maintenanceList.addEventListener("dragover", handleMaintenanceDragOver);
    el.maintenanceList.addEventListener("drop", handleMaintenanceDrop);
    el.maintenanceList.addEventListener("dragend", handleMaintenanceDragEnd);

    el.activityList.addEventListener("click", function (event) {
      const editButton = event.target.closest("[data-edit-activity]");
      const deleteButton = event.target.closest("[data-delete-activity]");

      if (editButton) startActivityEdit(editButton.dataset.editActivity);
      if (deleteButton) deleteActivity(deleteButton.dataset.deleteActivity);
    });

    el.partsList.addEventListener("click", function (event) {
      const editButton = event.target.closest("[data-edit-part]");
      const deleteButton = event.target.closest("[data-delete-part]");

      if (editButton) startPartEdit(editButton.dataset.editPart);
      if (deleteButton) deleteMaintenancePart(deleteButton.dataset.deletePart);
    });

    el.exportBtn.addEventListener("click", exportBackup);
    el.importInput.addEventListener("change", importBackup);
  }

  function showView(viewId) {
    document.querySelectorAll(".view").forEach(function (view) {
      view.classList.remove("active");
    });

    document.getElementById(viewId).classList.add("active");

    document.querySelectorAll(".tab-btn").forEach(function (button) {
      button.classList.toggle("active", button.dataset.view === viewId);
    });

    if (viewId === "kpiView") renderKpis();
    if (viewId === "settingsView") renderPartsList();
  }

  function updateActivityFormVisibility() {
    const sportKey = el.activitySport.value;
    const sport = SPORTS[sportKey];
    const isCommute = sportKey === "commute";

    el.elevationWrap.classList.toggle("hidden", !sport.elevation);
    el.paceWrap.classList.toggle("hidden", !sport.pace);
    el.kmWrap.classList.toggle("hidden", isCommute);
    el.commuteInfo.classList.toggle("hidden", !isCommute);

    if (isCommute) {
      el.commuteInfo.innerHTML =
        "Pendelstrecke wird automatisch gespeichert: <strong>" +
        state.settings.commuteDistanceKm +
        " km</strong>";
    }
  }

  function saveActivityFromForm(event) {
    event.preventDefault();

    const sportKey = el.activitySport.value;
    const sport = SPORTS[sportKey];
    const date = el.activityDate.value || today();

    const km =
      sportKey === "commute"
        ? Number(state.settings.commuteDistanceKm)
        : Number(el.activityKm.value || 0);

    const elevation = sport.elevation ? Number(el.activityElevation.value || 0) : 0;
    const pace = sport.pace ? el.activityPace.value.trim() : "";

    if (sportKey !== "commute" && km <= 0) {
      alert("Bitte Strecke in KM eingeben.");
      return;
    }

    if (sport.pace && pace && !isValidPace(pace)) {
      alert("Bitte Pace im Format mm:ss eingeben.");
      return;
    }

    const existingActivity = editingActivityId
      ? state.activities.find(function (activity) {
          return activity.id === editingActivityId;
        })
      : null;

    const activity = {
      id: editingActivityId || createId(),
      sport: sportKey,
      date: date,
      km: km,
      elevation: elevation,
      pace: pace,
      createdAt: existingActivity ? existingActivity.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (editingActivityId) {
      state.activities = state.activities.map(function (item) {
        return item.id === editingActivityId ? activity : item;
      });
    } else {
      state.activities.unshift(activity);
    }

    saveState();
    resetActivityForm();
    renderAll();
  }

  function resetActivityForm() {
    editingActivityId = null;

    el.activityFormTitle.textContent = "Aktivität erfassen";
    el.saveActivityBtn.textContent = "Aktivität speichern";
    el.cancelEditBtn.classList.add("hidden");

    el.activityDate.value = today();
    el.activityKm.value = "";
    el.activityElevation.value = "";
    el.activityPace.value = "";

    updateActivityFormVisibility();
  }

  function startActivityEdit(id) {
    const activity = state.activities.find(function (item) {
      return item.id === id;
    });

    if (!activity) return;

    editingActivityId = id;

    el.activityFormTitle.textContent = "Aktivität bearbeiten";
    el.saveActivityBtn.textContent = "Änderungen speichern";
    el.cancelEditBtn.classList.remove("hidden");

    el.activitySport.value = activity.sport;
    el.activityDate.value = activity.date;
    el.activityKm.value = activity.km || "";
    el.activityElevation.value = activity.elevation || "";
    el.activityPace.value = activity.pace || "";

    updateActivityFormVisibility();

    showView("homeView");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelActivityEdit() {
    resetActivityForm();
  }

  function deleteActivity(id) {
    if (!confirm("Diese Aktivität wirklich löschen?")) return;

    state.activities = state.activities.filter(function (item) {
      return item.id !== id;
    });

    saveState();
    renderAll();
  }

  function savePartFromForm(event) {
    event.preventDefault();

    const name = el.partName.value.trim();
    const sport = el.partSport.value;
    const tracking = el.partTracking.value;
    const interval = Number(el.partInterval.value || 0);
    const startValue = Number(el.partStartValue.value || 0);
    const resetDate = el.partResetDate.value || today();

    if (!name) {
      alert("Bitte einen Namen für das Ersatzteil eingeben.");
      return;
    }

    const existingPart = editingPartId
      ? state.settings.maintenanceParts.find(function (part) {
          return part.id === editingPartId;
        })
      : null;

    const resetAt =
      existingPart && existingPart.resetDate === resetDate
        ? existingPart.resetAt
        : null;

    const part = {
      id: editingPartId || createId(),
      name: name,
      sport: sport,
      tracking: tracking,
      interval: interval,
      startValue: startValue,
      resetDate: resetDate,
      resetAt: resetAt
    };

    if (editingPartId) {
      state.settings.maintenanceParts = state.settings.maintenanceParts.map(function (item) {
        return item.id === editingPartId ? part : item;
      });
    } else {
      state.settings.maintenanceParts.push(part);
    }

    ensureSportOrderIncludes(sport);

    saveState();
    resetPartForm();
    renderAll();
  }

  function startPartEdit(id) {
    const part = state.settings.maintenanceParts.find(function (item) {
      return item.id === id;
    });

    if (!part) return;

    editingPartId = id;

    el.partFormTitle.textContent = "Ersatzteil bearbeiten";
    el.savePartBtn.textContent = "Änderungen speichern";
    el.cancelPartEditBtn.classList.remove("hidden");

    el.partName.value = part.name || "";
    el.partSport.value = part.sport || "roadbike";
    el.partTracking.value = part.tracking || "km";
    el.partInterval.value = Number(part.interval || 0);
    el.partStartValue.value = Number(part.startValue || 0);
    el.partResetDate.value = part.resetDate || today();

    showView("settingsView");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelPartEdit() {
    resetPartForm();
  }

  function resetPartForm() {
    editingPartId = null;

    el.partFormTitle.textContent = "Ersatzteil anlegen";
    el.savePartBtn.textContent = "Ersatzteil speichern";
    el.cancelPartEditBtn.classList.add("hidden");

    el.partName.value = "";
    el.partSport.value = "roadbike";
    el.partTracking.value = "km";
    el.partInterval.value = "";
    el.partStartValue.value = 0;
    el.partResetDate.value = today();
  }

  function deleteMaintenancePart(id) {
    const part = state.settings.maintenanceParts.find(function (item) {
      return item.id === id;
    });

    if (!part) return;

    const confirmed = confirm('Ersatzteil "' + part.name + '" wirklich löschen?');

    if (!confirmed) return;

    state.settings.maintenanceParts = state.settings.maintenanceParts.filter(function (item) {
      return item.id !== id;
    });

    if (editingPartId === id) {
      resetPartForm();
    }

    saveState();
    renderAll();
  }

  function renderAll() {
    renderMaintenance();
    renderActivitiesAndResets();
    renderKpis();
    renderPartsList();
    updateDueBadge();
  }

  function renderActivitiesAndResets() {
    const timeline = [];

    state.activities.forEach(function (activity) {
      timeline.push({
        type: "activity",
        sortDate: activity.createdAt || activity.updatedAt || activity.date,
        data: activity
      });
    });

    state.resets.forEach(function (reset) {
      timeline.push({
        type: "reset",
        sortDate: reset.resetAt || reset.date,
        data: reset
      });
    });

    if (timeline.length === 0) {
      el.activityList.innerHTML = '<p class="empty">Noch keine Aktivitäten oder Resets eingetragen.</p>';
      return;
    }

    timeline.sort(function (a, b) {
      return String(b.sortDate).localeCompare(String(a.sortDate));
    });

    el.activityList.innerHTML = timeline
      .map(function (item) {
        return item.type === "reset"
          ? renderResetRow(item.data)
          : renderActivityRow(item.data);
      })
      .join("");
  }

  function renderActivityRow(activity) {
    const sport = SPORTS[activity.sport];

    return (
      '<div class="activity-row">' +
      '<div class="icon" style="background:' +
      sport.color +
      '">' +
      sport.emoji +
      "</div>" +
      '<div class="activity-main">' +
      "<strong>" +
      sport.label +
      "</strong>" +
      "<span>" +
      formatDate(activity.date) +
      " · " +
      activity.km +
      " km" +
      (activity.elevation ? " · " + activity.elevation + " hm" : "") +
      (activity.pace ? " · " + activity.pace + " min/km" : "") +
      "</span>" +
      "</div>" +
      '<div class="row-actions">' +
      '<button class="small-btn" type="button" data-edit-activity="' +
      activity.id +
      '">Bearbeiten</button>' +
      '<button class="danger-btn" type="button" data-delete-activity="' +
      activity.id +
      '">Löschen</button>' +
      "</div>" +
      "</div>"
    );
  }

  function renderResetRow(reset) {
    const sport = SPORTS[reset.sport];

    return (
      '<div class="reset-row">' +
      '<div class="icon" style="background:#475467">↺</div>' +
      '<div class="activity-main">' +
      "<strong>Reset</strong>" +
      "<span>" +
      formatDate(reset.date) +
      " · " +
      escapeHtml(reset.partName) +
      " · " +
      sport.label +
      "</span>" +
      "</div>" +
      "</div>"
    );
  }

  function renderMaintenance() {
    const parts = state.settings.maintenanceParts;

    if (!parts.length) {
      el.maintenanceList.innerHTML = '<p class="empty">Noch keine Ersatzteile angelegt.</p>';
      return;
    }

    const groups = groupPartsBySport(parts);
    const orderedSports = getOrderedSportsWithParts(groups);

    el.maintenanceList.innerHTML = orderedSports
      .map(function (sportKey) {
        const sport = SPORTS[sportKey];
        const sportParts = groups[sportKey] || [];

        return (
          '<div class="maintenance-sport-group" draggable="true" data-sport-group="' +
          sportKey +
          '">' +
          '<div class="maintenance-sport-header">' +
          "<div>" +
          "<strong>" +
          sport.emoji +
          " " +
          sport.label +
          "</strong>" +
          "</div>" +
          '<div class="drag-handle">↕</div>' +
          "</div>" +
          '<div class="stack maintenance-parts-dropzone" data-drop-sport="' +
          sportKey +
          '">' +
          sportParts.map(renderMaintenancePart).join("") +
          "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderMaintenancePart(part) {
    const used = calculatePartUsage(part);
    const interval = Number(part.interval || 0);
    const unit = part.tracking === "sessions" ? "Einheiten" : "km";

    if (interval <= 0) {
      return (
        '<div class="part-row" draggable="true" data-part-id="' +
        part.id +
        '" data-part-sport="' +
        part.sport +
        '">' +
        '<div class="part-header">' +
        "<div><strong>" +
        escapeHtml(part.name) +
        "</strong><span>Monitoring deaktiviert</span></div>" +
        '<button class="small-btn" type="button" data-reset-part="' +
        part.id +
        '">auf 0</button>' +
        "</div>" +
        '<div class="drag-hint">Zum Sortieren halten und ziehen</div>' +
        "</div>"
      );
    }

    const percent = Math.round((used / interval) * 100);
    const statusClass = percent >= 100 ? "danger" : percent >= 80 ? "warn" : "";

    return (
      '<div class="part-row ' +
      statusClass +
      '" draggable="true" data-part-id="' +
      part.id +
      '" data-part-sport="' +
      part.sport +
      '">' +
      '<div class="part-header">' +
      "<div><strong>" +
      escapeHtml(part.name) +
      "</strong><span>" +
      Math.round(used) +
      " / " +
      interval +
      " " +
      unit +
      " seit " +
      formatDate(part.resetDate) +
      "</span></div>" +
      '<button class="small-btn" type="button" data-reset-part="' +
      part.id +
      '">auf 0</button>' +
      "</div>" +
      '<div class="progress">' +
      '<div class="progress-fill" style="width:' +
      Math.min(percent, 100) +
      '%"></div>' +
      "</div>" +
      '<div class="drag-hint">Zum Sortieren halten und ziehen</div>' +
      "</div>"
    );
  }

  function renderPartsList() {
    const parts = state.settings.maintenanceParts;

    if (!parts.length) {
      el.partsList.innerHTML = '<p class="empty">Noch keine Ersatzteile angelegt.</p>';
      return;
    }

    const groups = groupPartsBySport(parts);
    const orderedSports = getOrderedSportsWithParts(groups);

    el.partsList.innerHTML = orderedSports
      .map(function (sportKey) {
        const sport = SPORTS[sportKey];
        const sportParts = groups[sportKey] || [];

        return (
          '<div class="settings-sport-group">' +
          '<div class="settings-sport-header">' +
          "<strong>" +
          sport.emoji +
          " " +
          sport.label +
          "</strong>" +
          "<span>" +
          sportParts.length +
          " Ersatzteil" +
          (sportParts.length === 1 ? "" : "e") +
          "</span>" +
          "</div>" +
          '<div class="stack">' +
          sportParts.map(renderPartListRow).join("") +
          "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderPartListRow(part) {
    const sport = SPORTS[part.sport];
    const unit = part.tracking === "sessions" ? "Einheiten" : "km";

    return (
      '<div class="part-list-row">' +
      '<div class="part-list-top">' +
      '<div class="part-list-main">' +
      "<strong>" +
      escapeHtml(part.name) +
      "</strong>" +
      "<span>" +
      sport.emoji +
      " " +
      sport.label +
      " · " +
      part.interval +
      " " +
      unit +
      " · Start " +
      Number(part.startValue || 0) +
      " · seit " +
      formatDate(part.resetDate) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="part-list-actions">' +
      '<button class="small-btn" type="button" data-edit-part="' +
      part.id +
      '">Bearbeiten</button>' +
      '<button class="danger-btn" type="button" data-delete-part="' +
      part.id +
      '">Löschen</button>' +
      "</div>" +
      "</div>"
    );
  }

  function calculatePartUsage(part) {
    const resetAt = part.resetAt || null;
    const resetDate = part.resetDate || today();

    const relevant = state.activities.filter(function (activity) {
      if (activity.sport !== part.sport) return false;

      if (resetAt && activity.createdAt) {
        return new Date(activity.createdAt).getTime() > new Date(resetAt).getTime();
      }

      return activity.date >= resetDate;
    });

    const base = Number(part.startValue || 0);

    if (part.tracking === "sessions") {
      return base + relevant.length;
    }

    return (
      base +
      relevant.reduce(function (sum, activity) {
        return sum + Number(activity.km || 0);
      }, 0)
    );
  }

  function resetMaintenancePart(id) {
    const partToReset = state.settings.maintenanceParts.find(function (part) {
      return part.id === id;
    });

    if (!partToReset) return;

    const resetDate = today();
    const resetAt = new Date().toISOString();

    state.settings.maintenanceParts = state.settings.maintenanceParts.map(function (part) {
      if (part.id !== id) return part;

      return {
        ...part,
        startValue: 0,
        resetDate: resetDate,
        resetAt: resetAt
      };
    });

    state.resets.unshift({
      id: createId(),
      type: "reset",
      date: resetDate,
      resetAt: resetAt,
      partId: partToReset.id,
      partName: partToReset.name,
      sport: partToReset.sport
    });

    saveState();
    renderAll();
  }

  function saveSettings() {
    state.settings.commuteDistanceKm = Number(el.commuteDistance.value || 0);

    saveState();
    updateActivityFormVisibility();
    renderAll();

    alert("Settings gespeichert.");
  }

  function renderKpis() {
    el.kpiContainer.innerHTML = Object.keys(SPORTS)
      .map(function (sportKey) {
        return renderSportKpi(sportKey);
      })
      .join("");

    Object.keys(SPORTS).forEach(function (sportKey) {
      const sport = SPORTS[sportKey];
      const activities = filteredActivities(sportKey);
      const monthly = aggregateMonthly(activities, sportKey);

      drawLine("chart-" + sportKey + "-km", monthly, "km", "KM / Monat", sport.color, function (v) {
        return Math.round(v) + " km";
      });

      drawLine("chart-" + sportKey + "-sessions", monthly, "sessions", "Einheiten / Monat", sport.color, function (v) {
        return Math.round(v) + " Einheiten";
      });

      if (sport.elevation) {
        drawLine("chart-" + sportKey + "-elevation", monthly, "elevation", "HM / Monat", sport.color, function (v) {
          return Math.round(v) + " hm";
        });
      }

      if (sport.pace) {
        const paceData = monthly.filter(function (row) {
          return row.avgPaceSeconds > 0;
        });

        drawLine("chart-" + sportKey + "-pace", paceData, "avgPaceSeconds", "Ø Pace / Monat", sport.color, secondsToPace);
      }
    });
  }

  function renderSportKpi(sportKey) {
    const sport = SPORTS[sportKey];
    const activities = filteredActivities(sportKey);
    const totals = totalsFor(activities);

    return (
      '<section class="card">' +
      '<div class="kpi-title">' +
      '<div class="icon big" style="background:' +
      sport.color +
      '">' +
      sport.emoji +
      "</div>" +
      "<div><p class='eyebrow'>" +
      sport.label +
      "</h2></div>" +
      "</div>" +
      '<div class="kpi-grid">' +
      '<div class="kpi-tile"><span>KM</span><strong>' +
      Math.round(totals.km) +
      "</strong></div>" +
      '<div class="kpi-tile"><span>Einheiten</span><strong>' +
      totals.sessions +
      "</strong></div>" +
      (sport.elevation
        ? '<div class="kpi-tile"><span>HM</span><strong>' +
          Math.round(totals.elevation) +
          "</strong></div>"
        : "") +
      (sport.pace
        ? '<div class="kpi-tile"><span>Ø Pace</span><strong>' +
          (totals.avgPaceSeconds ? secondsToPace(totals.avgPaceSeconds) : "—") +
          "</strong></div>"
        : "") +
      "</div>" +
      '<div class="chart-grid">' +
      '<div id="chart-' +
      sportKey +
      '-km" class="chart-box"></div>' +
      (sport.elevation
        ? '<div id="chart-' + sportKey + '-elevation" class="chart-box"></div>'
        : "") +
      '<div id="chart-' +
      sportKey +
      '-sessions" class="chart-box"></div>' +
      (sport.pace
        ? '<div id="chart-' + sportKey + '-pace" class="chart-box"></div>'
        : "") +
      "</div>" +
      "</section>"
    );
  }

  function filteredActivities(sportKey) {
    const all = state.activities.filter(function (activity) {
      return activity.sport === sportKey;
    });

    if (activeRange === "all") return all;

    const months = Number(activeRange);
    const cutoff = new Date();

    cutoff.setDate(1);
    cutoff.setMonth(cutoff.getMonth() - months + 1);

    const cutoffDate = cutoff.toISOString().slice(0, 10);

    return all.filter(function (activity) {
      return activity.date >= cutoffDate;
    });
  }

  function aggregateMonthly(activities, sportKey) {
    const months = monthRange(activities);
    const rows = {};

    months.forEach(function (month) {
      rows[month] = {
        month: month,
        km: 0,
        elevation: 0,
        sessions: 0,
        paceWeighted: 0,
        paceKm: 0,
        avgPaceSeconds: 0
      };
    });

    activities.forEach(function (activity) {
      const month = activity.date.slice(0, 7);

      if (!rows[month]) {
        rows[month] = {
          month: month,
          km: 0,
          elevation: 0,
          sessions: 0,
          paceWeighted: 0,
          paceKm: 0,
          avgPaceSeconds: 0
        };
      }

      rows[month].km += Number(activity.km || 0);
      rows[month].elevation += Number(activity.elevation || 0);
      rows[month].sessions += 1;

      if (sportKey === "running" && activity.pace && isValidPace(activity.pace)) {
        const seconds = paceToSeconds(activity.pace);
        const km = Number(activity.km || 0);

        rows[month].paceWeighted += seconds * km;
        rows[month].paceKm += km;
      }
    });

    return Object.values(rows)
      .map(function (row) {
        row.avgPaceSeconds = row.paceKm > 0 ? Math.round(row.paceWeighted / row.paceKm) : 0;
        return row;
      })
      .sort(function (a, b) {
        return a.month.localeCompare(b.month);
      });
  }

  function monthRange(activities) {
    if (activeRange !== "all") {
      const amount = Number(activeRange);
      const result = [];
      const date = new Date();

      date.setDate(1);
      date.setMonth(date.getMonth() - amount + 1);

      for (let i = 0; i < amount; i++) {
        result.push(date.toISOString().slice(0, 7));
        date.setMonth(date.getMonth() + 1);
      }

      return result;
    }

    if (!activities.length) return [today().slice(0, 7)];

    const sorted = activities.slice().sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });

    const start = new Date(sorted[0].date.slice(0, 7) + "-01T00:00:00");
    const end = new Date();
    const result = [];
    const cursor = new Date(start);

    while (cursor <= end) {
      result.push(cursor.toISOString().slice(0, 7));
      cursor.setMonth(cursor.getMonth() + 1);
    }

    return result;
  }

  function totalsFor(activities) {
    let km = 0;
    let elevation = 0;
    let sessions = activities.length;
    let paceWeighted = 0;
    let paceKm = 0;

    activities.forEach(function (activity) {
      km += Number(activity.km || 0);
      elevation += Number(activity.elevation || 0);

      if (activity.pace && isValidPace(activity.pace)) {
        const seconds = paceToSeconds(activity.pace);
        const activityKm = Number(activity.km || 0);

        paceWeighted += seconds * activityKm;
        paceKm += activityKm;
      }
    });

    return {
      km: km,
      elevation: elevation,
      sessions: sessions,
      avgPaceSeconds: paceKm > 0 ? Math.round(paceWeighted / paceKm) : null
    };
  }

  function drawLine(containerId, data, key, title, color, formatter) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!data.length) {
      container.innerHTML =
        '<div class="chart-header">' +
        '<div class="chart-title">' +
        title +
        "</div>" +
        "</div>" +
        '<p class="empty">Keine Daten vorhanden.</p>';
      return;
    }

    const width = 300;
    const height = 150;
    const leftPad = 34;
    const rightPad = 10;
    const topPad = 18;
    const bottomPad = 26;

    const values = data.map(function (row) {
      return Number(row[key] || 0);
    });

    const max = Math.max.apply(null, values.concat([1]));
    const min = Math.min.apply(null, values.concat([0]));
    const range = max - min || 1;

    const points = data.map(function (row, index) {
      const x =
        data.length === 1
          ? width / 2
          : leftPad + (index * (width - leftPad - rightPad)) / (data.length - 1);

      const y =
        height -
        bottomPad -
        ((Number(row[key] || 0) - min) * (height - topPad - bottomPad)) / range;

      return {
        x: x,
        y: y,
        row: row
      };
    });

    const path = points
      .map(function (point, index) {
        return (index === 0 ? "M " : "L ") + point.x + " " + point.y;
      })
      .join(" ");

    const yTicks = [0, 0.5, 1].map(function (ratio) {
      const value = min + range * ratio;
      const y =
        height -
        bottomPad -
        ((value - min) * (height - topPad - bottomPad)) / range;

      return {
        y: y,
        value: value
      };
    });

    const yAxisLabels = yTicks
      .map(function (tick) {
        return (
          '<line x1="' +
          leftPad +
          '" y1="' +
          tick.y +
          '" x2="' +
          (width - rightPad) +
          '" y2="' +
          tick.y +
          '" stroke="#eef2f7" stroke-width="1" />' +
          '<text x="' +
          (leftPad - 6) +
          '" y="' +
          (tick.y + 4) +
          '" text-anchor="end" class="chart-label">' +
          shortAxisValue(tick.value, key) +
          "</text>"
        );
      })
      .join("");

    const xLabels = points
      .map(function (point, index) {
        if (data.length > 6 && index % Math.ceil(data.length / 3) !== 0) return "";

        return (
          '<text x="' +
          point.x +
          '" y="' +
          (height - 5) +
          '" text-anchor="middle" class="chart-label">' +
          formatMonthShort(point.row.month) +
          "</text>"
        );
      })
      .join("");

    const chartId = "tooltip-" + containerId;

    const hitAreas = points
      .map(function (point, index) {
        const rawValue = point.row[key] || 0;
        const displayValue = formatter(rawValue);
        const displayMonth = formatMonthShort(point.row.month);

        return (
          '<g class="chart-hit-area" data-index="' +
          index +
          '">' +
          '<rect x="' +
          Math.max(leftPad, point.x - 18) +
          '" y="' +
          topPad +
          '" width="36" height="' +
          (height - topPad - bottomPad) +
          '" fill="transparent" ' +
          'data-tooltip-id="' +
          chartId +
          '" data-x="' +
          point.x +
          '" data-y="' +
          point.y +
          '" data-month="' +
          displayMonth +
          '" data-value="' +
          escapeHtml(displayValue) +
          '" />' +
          "</g>"
        );
      })
      .join("");

    const visiblePoints = points
      .map(function (point) {
        return (
          '<circle class="chart-point" cx="' +
          point.x +
          '" cy="' +
          point.y +
          '" r="3" fill="' +
          color +
          '" />'
        );
      })
      .join("");

    container.innerHTML =
      '<div class="chart-header">' +
      '<div class="chart-title">' +
      title +
      "</div>" +
      "</div>" +
      '<div class="chart-wrapper">' +
      '<svg class="chart-svg" viewBox="0 0 ' +
      width +
      " " +
      height +
      '">' +
      yAxisLabels +
      '<line x1="' +
      leftPad +
      '" y1="' +
      topPad +
      '" x2="' +
      leftPad +
      '" y2="' +
      (height - bottomPad) +
      '" stroke="#d0d5dd" stroke-width="1.5" />' +
      '<line x1="' +
      leftPad +
      '" y1="' +
      (height - bottomPad) +
      '" x2="' +
      (width - rightPad) +
      '" y2="' +
      (height - bottomPad) +
      '" stroke="#d0d5dd" stroke-width="1.5" />' +
      '<path d="' +
      path +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"></path>' +
      visiblePoints +
      hitAreas +
      xLabels +
      "</svg>" +
      '<div id="' +
      chartId +
      '" class="chart-tooltip hidden">' +
      '<span class="chart-tooltip-month"></span>' +
      '<strong class="chart-tooltip-value"></strong>' +
      "</div>" +
      "</div>";

    const wrapper = container.querySelector(".chart-wrapper");
    const tooltip = container.querySelector("#" + chartId);
    const hitRects = container.querySelectorAll(".chart-hit-area rect");

    hitRects.forEach(function (rect) {
      rect.addEventListener("click", function (event) {
        event.stopPropagation();

        const tooltipX = Number(rect.dataset.x);
        const tooltipY = Number(rect.dataset.y);
        const month = rect.dataset.month;
        const value = rect.dataset.value;

        tooltip.querySelector(".chart-tooltip-month").textContent = month;
        tooltip.querySelector(".chart-tooltip-value").textContent = value;

        tooltip.classList.remove("hidden");

        const wrapperWidth = wrapper.getBoundingClientRect().width;
        const scale = wrapperWidth / width;

        const left = tooltipX * scale;
        const top = tooltipY * scale;

        tooltip.style.left = left + "px";
        tooltip.style.top = Math.max(8, top - 46) + "px";
      });
    });

    wrapper.addEventListener("mouseleave", function () {
      tooltip.classList.add("hidden");
    });
  }

  function handleMaintenanceDragStart(event) {
    const partElement = event.target.closest("[data-part-id]");
    const sportElement = event.target.closest("[data-sport-group]");

    draggedPartId = null;
    draggedSportKey = null;

    if (partElement) {
      draggedPartId = partElement.dataset.partId;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "part:" + draggedPartId);
      partElement.classList.add("dragging");
      return;
    }

    if (sportElement) {
      draggedSportKey = sportElement.dataset.sportGroup;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "sport:" + draggedSportKey);
      sportElement.classList.add("dragging");
    }
  }

  function handleMaintenanceDragOver(event) {
    const targetPart = event.target.closest("[data-part-id]");
    const targetSport = event.target.closest("[data-sport-group]");
    const dropZone = event.target.closest("[data-drop-sport]");

    if (draggedPartId && (targetPart || dropZone)) {
      event.preventDefault();
    }

    if (draggedSportKey && targetSport) {
      event.preventDefault();
    }
  }

  function handleMaintenanceDrop(event) {
    event.preventDefault();

    if (draggedSportKey) {
      const targetSportElement = event.target.closest("[data-sport-group]");
      if (!targetSportElement) return;

      const targetSportKey = targetSportElement.dataset.sportGroup;

      reorderSportGroups(draggedSportKey, targetSportKey);
      clearDragState();
      return;
    }

    if (draggedPartId) {
      const targetPartElement = event.target.closest("[data-part-id]");
      const targetDropZone = event.target.closest("[data-drop-sport]");

      const draggedPart = state.settings.maintenanceParts.find(function (part) {
        return part.id === draggedPartId;
      });

      if (!draggedPart) return;

      if (targetPartElement) {
        const targetPartId = targetPartElement.dataset.partId;

        const targetPart = state.settings.maintenanceParts.find(function (part) {
          return part.id === targetPartId;
        });

        if (!targetPart) return;

        if (draggedPart.sport !== targetPart.sport) {
          clearDragState();
          return;
        }

        reorderPartsWithinSport(draggedPartId, targetPartId, draggedPart.sport);
        clearDragState();
        return;
      }

      if (targetDropZone) {
        const targetSportKey = targetDropZone.dataset.dropSport;

        if (draggedPart.sport !== targetSportKey) {
          clearDragState();
          return;
        }

        movePartToEndOfSport(draggedPartId, targetSportKey);
        clearDragState();
      }
    }
  }

  function handleMaintenanceDragEnd() {
    clearDragState();
  }

  function clearDragState() {
    draggedSportKey = null;
    draggedPartId = null;

    document.querySelectorAll(".dragging").forEach(function (element) {
      element.classList.remove("dragging");
    });
  }

  function reorderSportGroups(sourceSportKey, targetSportKey) {
    if (sourceSportKey === targetSportKey) return;

    const order = state.settings.sportOrder || Object.keys(SPORTS);

    const cleanedOrder = order.filter(function (sportKey) {
      return Boolean(SPORTS[sportKey]);
    });

    ensureSportOrderIncludes(sourceSportKey);
    ensureSportOrderIncludes(targetSportKey);

    const sourceIndex = cleanedOrder.indexOf(sourceSportKey);
    const targetIndex = cleanedOrder.indexOf(targetSportKey);

    if (sourceIndex === -1 || targetIndex === -1) return;

    cleanedOrder.splice(sourceIndex, 1);
    cleanedOrder.splice(targetIndex, 0, sourceSportKey);

    state.settings.sportOrder = cleanedOrder;

    saveState();
    renderAll();
  }

  function reorderPartsWithinSport(sourcePartId, targetPartId, sportKey) {
    if (sourcePartId === targetPartId) return;

    const sportParts = state.settings.maintenanceParts.filter(function (part) {
      return part.sport === sportKey;
    });

    const otherParts = state.settings.maintenanceParts.filter(function (part) {
      return part.sport !== sportKey;
    });

    const sourceIndex = sportParts.findIndex(function (part) {
      return part.id === sourcePartId;
    });

    const targetIndex = sportParts.findIndex(function (part) {
      return part.id === targetPartId;
    });

    if (sourceIndex === -1 || targetIndex === -1) return;

    const moved = sportParts.splice(sourceIndex, 1)[0];
    sportParts.splice(targetIndex, 0, moved);

    state.settings.maintenanceParts = rebuildPartsBySportOrder(otherParts, sportParts, sportKey);

    saveState();
    renderAll();
  }

  function movePartToEndOfSport(sourcePartId, sportKey) {
    const sportParts = state.settings.maintenanceParts.filter(function (part) {
      return part.sport === sportKey;
    });

    const otherParts = state.settings.maintenanceParts.filter(function (part) {
      return part.sport !== sportKey;
    });

    const sourceIndex = sportParts.findIndex(function (part) {
      return part.id === sourcePartId;
    });

    if (sourceIndex === -1) return;

    const moved = sportParts.splice(sourceIndex, 1)[0];
    sportParts.push(moved);

    state.settings.maintenanceParts = rebuildPartsBySportOrder(otherParts, sportParts, sportKey);

    saveState();
    renderAll();
  }

  function rebuildPartsBySportOrder(otherParts, changedSportParts, changedSportKey) {
    const result = [];
    const order = state.settings.sportOrder || Object.keys(SPORTS);

    order.forEach(function (sportKey) {
      if (sportKey === changedSportKey) {
        changedSportParts.forEach(function (part) {
          result.push(part);
        });
      } else {
        otherParts
          .filter(function (part) {
            return part.sport === sportKey;
          })
          .forEach(function (part) {
            result.push(part);
          });
      }
    });

    otherParts
      .filter(function (part) {
        return !order.includes(part.sport);
      })
      .forEach(function (part) {
        result.push(part);
      });

    return result;
  }

  function groupPartsBySport(parts) {
    const groups = {};

    parts.forEach(function (part) {
      if (!groups[part.sport]) groups[part.sport] = [];
      groups[part.sport].push(part);
    });

    return groups;
  }

  function getOrderedSportsWithParts(groups) {
    const defaultOrder = Object.keys(SPORTS);

    if (!state.settings.sportOrder || !Array.isArray(state.settings.sportOrder)) {
      state.settings.sportOrder = defaultOrder;
    }

    const existingOrder = state.settings.sportOrder.filter(function (sportKey) {
      return Boolean(SPORTS[sportKey]);
    });

    const missingSports = defaultOrder.filter(function (sportKey) {
      return !existingOrder.includes(sportKey);
    });

    const fullOrder = existingOrder.concat(missingSports);

    state.settings.sportOrder = fullOrder;

    return fullOrder.filter(function (sportKey) {
      return groups[sportKey] && groups[sportKey].length > 0;
    });
  }

  function ensureSportOrderIncludes(sportKey) {
    if (!state.settings.sportOrder || !Array.isArray(state.settings.sportOrder)) {
      state.settings.sportOrder = Object.keys(SPORTS);
    }

    if (!state.settings.sportOrder.includes(sportKey)) {
      state.settings.sportOrder.push(sportKey);
    }
  }

  function updateDueBadge() {
    const dueCount = state.settings.maintenanceParts.filter(function (part) {
      const interval = Number(part.interval || 0);
      if (interval <= 0) return false;
      return calculatePartUsage(part) >= interval;
    }).length;

    el.dueBadge.classList.toggle("hidden", dueCount === 0);
    el.dueBadge.textContent = dueCount + " fällig";

    if ("setAppBadge" in navigator && "clearAppBadge" in navigator) {
      if (dueCount > 0) {
        navigator.setAppBadge(dueCount).catch(function () {});
      } else {
        navigator.clearAppBadge().catch(function () {});
      }
    }
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "cardio-backup-" + today() + ".json";
    link.click();

    URL.revokeObjectURL(url);
  }

  function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = function () {
      try {
        const imported = JSON.parse(reader.result);

        if (!Array.isArray(imported.activities) || !imported.settings) {
          alert("Ungültiges Backup.");
          return;
        }

        state = normalizeImportedState(imported);
        saveState();
        resetPartForm();
        renderAll();
        alert("Backup importiert.");
      } catch (error) {
        alert("Backup konnte nicht importiert werden.");
      }
    };

    reader.readAsText(file);
    event.target.value = "";
  }

  function normalizeImportedState(imported) {
    const defaultSportOrder = Object.keys(SPORTS);
    const importedOrder = Array.isArray(imported.settings?.sportOrder)
      ? imported.settings.sportOrder
      : defaultSportOrder;

    const cleanedOrder = importedOrder.filter(function (key) {
      return Boolean(SPORTS[key]);
    });

    const missingSports = defaultSportOrder.filter(function (key) {
      return !cleanedOrder.includes(key);
    });

    return {
      activities: Array.isArray(imported.activities)
        ? imported.activities.map(function (activity) {
            return {
              ...activity,
              createdAt: activity.createdAt || activity.updatedAt || new Date().toISOString()
            };
          })
        : [],
      resets: Array.isArray(imported.resets) ? imported.resets : [],
      settings: {
        commuteDistanceKm: Number(imported.settings?.commuteDistanceKm ?? 15),
        sportOrder: cleanedOrder.concat(missingSports),
        maintenanceParts: Array.isArray(imported.settings?.maintenanceParts)
          ? imported.settings.maintenanceParts.map(function (part) {
              return {
                ...part,
                resetAt: part.resetAt || null
              };
            })
          : []
      }
    };
  }

  function defaultState() {
    return {
      activities: [],
      resets: [],
      settings: {
        commuteDistanceKm: 15,
        sportOrder: Object.keys(SPORTS),
        maintenanceParts: []
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) {
        return defaultState();
      }

      const parsed = JSON.parse(raw);

      return normalizeImportedState(parsed);
    } catch (error) {
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function createId() {
    if (window.crypto && crypto.randomUUID) {
      return crypto.randomUUID();
    }

    return "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function isValidPace(value) {
    return /^\d{1,2}:\d{2}$/.test(value);
  }

  function paceToSeconds(value) {
    const parts = value.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function secondsToPace(value) {
    if (!value) return "—";

    const rounded = Math.round(value);
    const minutes = Math.floor(rounded / 60);
    const seconds = String(rounded % 60).padStart(2, "0");

    return minutes + ":" + seconds;
  }

  function formatMonthShort(monthValue) {
    const parts = monthValue.split("-");
    const year = parts[0].slice(2);
    const month = parts[1];

    return month + "/" + year;
  }

  function shortAxisValue(value, key) {
    if (key === "avgPaceSeconds") return secondsToPace(value);

    if (value >= 1000) return Math.round(value / 1000) + "k";

    return String(Math.round(value));
  }

  function formatDate(value) {
    if (!value) return "";

    const parts = value.split("-");
    if (parts.length !== 3) return value;

    return parts[2] + "." + parts[1] + "." + parts[0];
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }
})();