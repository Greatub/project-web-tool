function recordAudit(wbs, action, detail) {
  auditLog.unshift({
    time: nowTimestamp(),
    ver: activeVersionTag,
    wbs: wbs || "-",
    action,
    detail,
  });
  if (auditLog.length > 200) auditLog.length = 200;
  saveState();
}

function downloadBlob(content, filename, mime) {
  const type = typeof content === "string" && mime && !/charset=/i.test(mime) ? mime + ";charset=utf-8;" : mime;
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

let lastSaveError = "";

let storageReadBlocked = false;

// Generic workspace: one localStorage write commits the complete workspace.
const WORKSPACE_KEY = "project-web-tool:workspace:v1";

let workspace = { schemaVersion: 1, activeProjectId: null, projects: {} },
  projectId = "",
  projectMeta = {},
  projectSettings = {};

function currentBundle() {
  return {
    schemaVersion: 2,
    projectId,
    metadata: copy(projectMeta),
    settings: copy(projectSettings),
    currentData: copy(projectData),
    versionHistory: copy(versionList),
    auditLog: copy(auditLog),
    activeVersionTag,
    recoveryPoints: copy(excelRecoveryPoints),
  };
}

function commitWorkspace(next) {
  // Track meaningful project saves, rather than redraws or language preferences.
  const id = next.activeProjectId;
  if (id && next.projects[id]) {
    next.savedAt = { ...(next.savedAt || {}) };
    if (!next.savedAt[id] || !workspace.projects[id] ||
        backupContent(next.projects[id]) !== backupContent(workspace.projects[id]))
      next.savedAt[id] = new Date().toISOString();
    for (const savedId of Object.keys(next.savedAt))
      if (!next.projects[savedId]) delete next.savedAt[savedId];
  }
  const serialized = JSON.stringify(next);
  localStorage.setItem(WORKSPACE_KEY, serialized);
  workspace = next;
  workspaceChars = WORKSPACE_KEY.length + serialized.length;
}

// Storage usage. Browsers allow roughly five million characters of localStorage per origin, and every
// file:// page shares one origin, so usage counts all keys, not only this app's workspace.
const STORAGE_LIMIT_CHARS = 5 * 1024 * 1024;
const STORAGE_WARN_RATIO = 0.8;
let workspaceChars = null,
  otherStorageChars = null,
  unsavedSince = "";

function storageUsage() {
  try {
    if (workspaceChars === null || otherStorageChars === null) {
      let other = 0;
      for (let i = 0; i < (localStorage.length || 0); i++) {
        const key = localStorage.key(i);
        if (key !== WORKSPACE_KEY) other += key.length + (localStorage.getItem(key) || "").length;
      }
      otherStorageChars = other;
      if (workspaceChars === null)
        workspaceChars = WORKSPACE_KEY.length + (localStorage.getItem(WORKSPACE_KEY) || "").length;
    }
  } catch (e) {
    return { used: 0, ratio: 0 };
  }
  const used = workspaceChars + otherStorageChars;
  return { used, ratio: used / STORAGE_LIMIT_CHARS };
}

function formatStorageSize(chars) {
  return chars < 1024 * 1024
    ? Math.max(1, Math.round(chars / 1024)) + " KB"
    : (chars / (1024 * 1024)).toFixed(1) + " MB";
}

// A persistent banner replaces one-off alerts: it stays until data is saved again.
function updateSaveBanner() {
  updateDataSafetyStatus();
  const banner = document.getElementById("saveBanner");
  if (!banner) return;
  const usage = storageUsage();
  let level = "",
    message = "";
  if (storageReadBlocked) {
    level = "error";
    message = t("msgBannerReadBlocked", lastSaveError);
  } else if (lastSaveError) {
    level = "error";
    message = t("msgBannerSaveFailed", unsavedSince, lastSaveError);
  } else if (usage.ratio >= STORAGE_WARN_RATIO) {
    level = "warning";
    message = t("msgBannerStorageHigh", Math.round(usage.ratio * 100), formatStorageSize(usage.used));
  }
  banner.hidden = !level;
  if (!level) return;
  banner.className = "save-banner save-banner-" + level;
  banner.innerHTML =
    '<span class="save-banner-text">' +
    escapeHtml(message) +
    '</span><button type="button" class="btn" onclick="exportVersionBundle()">' +
    t("msgExportJsonBackup") +
    "</button>" +
    (lastSaveError && !storageReadBlocked
      ? '<button type="button" class="btn" onclick="retrySave()">' + t("msgRetrySave") + "</button>"
      : "");
}

function retrySave() {
  otherStorageChars = null;
  if (saveState()) renderProjectControls();
}

function normalizeDefaultName(b) {
  if (b.metadata.name === "空白项目" && b.metadata.customName !== true) {
    b.metadata.name = "Untitled project";
    return true;
  }
  return false;
}

function selectBundle(b) {
  validateBundle(b);
  normalizeDefaultName(b);
  excelRecoveryPoints = (b.recoveryPoints || []).map(compactRecoveryPoint);
  projectId = b.projectId;
  projectMeta = copy(b.metadata);
  projectSettings = copy(b.settings);
  projectData = copy(b.currentData);
  versionList = b.versionHistory.map(compactVersion);
  auditLog = copy(b.auditLog);
  activeVersionTag = b.activeVersionTag;
  selectedBaselineTag = "NONE";
  // The interface language is a per-browser preference (see i18n.js); project settings no longer change it.
  clearUndoHistory();
  document.getElementById("statusDateInput").value = projectSettings.statusDate;
  for (const id of ["fltFamily", "fltPerson", "fltRole"]) document.getElementById(id).value = "ALL";
  document.getElementById("fltBaseline").value = "NONE";
}

function loadState() {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (raw) {
      const candidate = JSON.parse(raw);
      if (
        candidate.schemaVersion !== 1 ||
        !candidate.projects ||
        !candidate.projects[candidate.activeProjectId]
      )
        throw inputError("msgInvalidWorkspace");
      let migrated = false;
      for (const [id, b] of Object.entries(candidate.projects)) {
        if (b.schemaVersion === 1) {
          candidate.projects[id] = migrateBundle(b);
          migrated = true;
        }
        if (normalizeDefaultName(candidate.projects[id])) migrated = true;
        validateBundle(candidate.projects[id]);
        if (id !== b.projectId) throw inputError("msgProjectIdMismatch");
      }
      if (migrated) {
        localStorage.setItem(WORKSPACE_KEY + ":before-groups:" + new Date().toISOString(), raw);
        otherStorageChars = null;
        commitWorkspace(candidate);
      } else workspace = candidate;
    } else {
      const b = newProject("Untitled project");
      const next = { schemaVersion: 1, activeProjectId: b.projectId, projects: { [b.projectId]: b } };
      commitWorkspace(next);
    }
    selectBundle(workspace.projects[workspace.activeProjectId]);
  } catch (e) {
    storageReadBlocked = true;
    lastSaveError = e.message;
    const b = newProject("Recovery workspace (unsaved)");
    selectBundle(b);
    updateSaveBanner();
  }
}

function saveState() {
  if (storageReadBlocked) return false;
  try {
    projectSettings.language = curLang;
    projectSettings.statusDate =
      document.getElementById("statusDateInput").value || projectSettings.statusDate;
    const b = validateBundle(currentBundle()),
      next = copy(workspace);
    next.projects[projectId] = b;
    next.activeProjectId = projectId;
    commitWorkspace(next);
    lastSaveError = "";
    unsavedSince = "";
    updateSaveBanner();
    return true;
  } catch (e) {
    lastSaveError = e.message;
    unsavedSince = unsavedSince || nowTimestamp();
    updateSaveBanner();
    return false;
  }
}

function switchProject(id) {
  if (!saveState()) return;
  try {
    const target = validateBundle(copy(workspace.projects[id]));
    const next = copy(workspace);
    next.activeProjectId = id;
    commitWorkspace(next);
    selectBundle(target);
    applyStaticI18n();
    renderAll();
  } catch (e) {
    showError(e.message);
    renderProjectControls();
  }
}

// Deletes a project. The workspace always keeps at least one project, so deleting the last one
// leaves a new blank project in its place.
function removeProject(id) {
  if (storageReadBlocked) throw inputError("msgStoragePausedExportABackupAnd");
  const next = copy(workspace);
  const removed = next.projects[id];
  if (!removed) throw inputError("msgProjectNotFound");
  delete next.projects[id];
  let remaining = Object.values(next.projects);
  if (!remaining.length) {
    const blank = newProject("Untitled project");
    next.projects[blank.projectId] = blank;
    remaining = [blank];
  }
  const target = remaining.find((b) => !b.metadata.archived) || remaining[0];
  next.activeProjectId = target.projectId;
  commitWorkspace(next);
  selectBundle(copy(target));
  applyStaticI18n();
  renderAll();
  return removed.metadata.name;
}

function addProject(b) {
  validateBundle(b);
  if (!saveState()) throw inputError("msgCurrentProjectCouldNotBeSaved");
  const next = copy(workspace);
  if (next.projects[b.projectId]) throw inputError("msgDuplicateProjectId");
  next.projects[b.projectId] = b;
  next.activeProjectId = b.projectId;
  commitWorkspace(next);
  selectBundle(b);
  applyStaticI18n();
  renderAll();
}

// Receipts contain only a timestamp and a SHA-256 revision, never task/personnel data.
const BACKUP_RECEIPT_PREFIX = "project-web-tool:json-download:";
let dataSafetySequence = 0;

function backupContent(bundle) {
  const b = copy(bundle);
  delete b.settings.language;
  b.currentData = compactData(b.currentData);
  b.versionHistory = b.versionHistory.map(compactVersion);
  b.recoveryPoints = (b.recoveryPoints || []).map(compactRecoveryPoint);
  // compactData already removes task display state. Preserve similarly named user keys in aliases.
  return JSON.stringify(b, (key, value) => value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map((name) => [name, value[name]])) : value);
}

async function backupRevision(bundle) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(backupContent(bundle)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function readableSaveTime(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString(curLang === "zh" ? "zh-CN" : "en-GB", { hour12: false })
    : "";
}

async function updateDataSafetyStatus() {
  const node = document.getElementById("dataSafetyStatus");
  if (!node) return;
  const sequence = ++dataSafetySequence;
  if (storageReadBlocked || lastSaveError) {
    node.textContent = t("guideUnsaved");
    return;
  }
  const saved = readableSaveTime(workspace.savedAt?.[projectId]);
  const savedText = saved ? t("guideSavedAt", saved) : t("msgDataStoredInThisBrowser");
  node.textContent = savedText + "\n" + t("guideCheckingBackup");
  try {
    const raw = localStorage.getItem(BACKUP_RECEIPT_PREFIX + projectId);
    let backupText = t("guideNoBackup");
    if (raw) {
      const receipt = JSON.parse(raw);
      if (!/^[a-f0-9]{64}$/.test(receipt.revision) || !readableSaveTime(receipt.at))
        throw new Error("Invalid download receipt");
      const revision = await backupRevision(currentBundle());
      backupText = t(revision === receipt.revision ? "guideBackupCurrent" : "guideBackupChanged", readableSaveTime(receipt.at));
    }
    if (sequence === dataSafetySequence) node.textContent = savedText + "\n" + backupText;
  } catch (error) {
    if (sequence === dataSafetySequence) node.textContent = savedText + "\n" + t("guideBackupUnknown");
  }
}

async function exportVersionBundle() {
  // Capture identity and content before hashing: switching/editing during hashing cannot mark
  // another project, or a newer revision, as backed up.
  const bundle = currentBundle();
  try {
    let revision = null;
    try { revision = await backupRevision(bundle); } catch (error) { /* Download still works without Web Crypto. */ }
    downloadBlob(
      JSON.stringify(bundle, null, 2),
      "Project_" + bundle.projectId + "_" + new Date().toISOString().replace(/[:.]/g, "-") +
        "_" + crypto.randomUUID().slice(0, 8) + ".json",
      "application/json",
    );
    try {
      if (revision) localStorage.setItem(BACKUP_RECEIPT_PREFIX + bundle.projectId,
          JSON.stringify({ at: new Date().toISOString(), revision }));
      otherStorageChars = null;
    } catch (error) {
      // A failed receipt must not prevent the actual backup download.
    }
    updateDataSafetyStatus();
    return true;
  } catch (error) {
    showError(t("msgExportFailed") + error.message);
    return false;
  }
}
