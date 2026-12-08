// Workflow checks: phases, moving tasks, undo/redo, archive, project deletion, versions, language.
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const html = fs.readFileSync(path.join(__dirname, "../../src/index.html"), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1].split("// Synchronize scroll")[0];

const nodes = new Map();
const storage = new Map();
const layoutTables = [
  { style: {}, _colgroup: { innerHTML: "" }, querySelector: () => layoutTables[0]._colgroup },
  { style: {}, _colgroup: { innerHTML: "" }, querySelector: () => layoutTables[1]._colgroup },
];
const document = {
  documentElement: { style: { setProperty() {} }, lang: "en" },
  body: { classList: { add() {}, remove() {}, toggle() {} } },
  createElement(tag) {
    const el = {
      tagName: String(tag).toUpperCase(),
      style: {},
      dataset: {},
      className: "",
      classList: { add() {}, remove() {}, toggle() {} },
      _html: "",
      textContent: "",
      children: [],
      appendChild(c) {
        this.children.push(c);
        return c;
      },
    };
    Object.defineProperty(el, "innerHTML", {
      get() {
        return el._html;
      },
      set(val) {
        el._html = String(val ?? "");
      },
    });
    return el;
  },
  querySelectorAll(sel) {
    if (sel === "#leftHeader table,#wbsBodyTable") return layoutTables;
    return [];
  },
  getElementById(id) {
    if (!nodes.has(id)) {
      // Like real inputs, values are always strings.
      let v = "";
      let html = "";
      const children = [];
      nodes.set(id, {
        get value() {
          return v;
        },
        set value(next) {
          v = String(next ?? "");
        },
        textContent: "",
        get innerHTML() {
          return html;
        },
        set innerHTML(next) {
          html = String(next ?? "");
          if (html === "") children.length = 0;
        },
        hidden: false,
        disabled: false,
        style: {},
        dataset: {},
        options: [{}, {}, {}, {}],
        clientWidth: 800,
        children,
        appendChild(c) {
          children.push(c);
          return c;
        },
        setAttribute() {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      });
    }
    return nodes.get(id);
  },
};
const localStorage = {
  get length() {
    return storage.size;
  },
  key: (i) => [...storage.keys()][i] ?? null,
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
};
const ctx = vm.createContext({
  console,
  window: { innerWidth: 1440 },
  document,
  localStorage,
  crypto,
  Date,
  Map,
  Set,
  Number,
  String,
  JSON,
  Blob,
  Response,
  DecompressionStream,
  TextEncoder,
  TextDecoder,
  Uint8Array,
  DataView,
});
vm.runInContext(script, ctx);
const run = (source) => vm.runInContext(source, ctx);
const value = (id, v) => (document.getElementById(id).value = v);

let checks = 0;
async function test(name, fn) {
  await fn();
  checks++;
  console.log("PASS " + name);
}

(async () => {
  run(`globalThis.__realApplyStaticI18n = applyStaticI18n;
    loadState(); renderAll = () => {}; applyStaticI18n = () => {}; renderAllKeepingFocus = () => {};
    openAppDialog = () => {}; closeAppDialog = () => {};
    setDialogError = (d, m) => { if (m) throw new Error(m); };
    askConfirm = async () => true; showMessage = async () => true;
    showError = (m) => { throw new Error(m); };
    addProject(newProject("Workflow", syntheticData())); recalculateSchedule();`);

  await test("next WBS numbers are suggested for phases and children", () => {
    assert.equal(run("suggestPhaseWbs()"), "2");
    assert.equal(run("suggestChildWbs('1', 'Main Task')"), "1.2");
    assert.equal(run("suggestChildWbs('1.1', 'Sub-task')"), "1.1.3");
  });

  await test("empty phases stay visible in the table", () => {
    run("transactionalEdit((data) => data.push({ wbs: '2', name: 'Launch', mainTasks: [] }))");
    assert.ok(run("getVisibleRows().some((r) => r.obj.wbs === '2')"));
  });

  await test("renaming a phase WBS renames its tasks and their predecessors", () => {
    run("transactionalEdit((data) => renameWbs(data, '1', '7'))");
    assert.deepEqual(run("allItems(projectData).map((x) => x.wbs)"), ["7", "7.1", "7.1.1", "7.1.2", "2"]);
    assert.equal(run("findSubtaskByWbs('7.1.2').pred"), "7.1.1");
  });

  await test("phases and tasks move up and down within their parent", () => {
    assert.equal(run("moveWithinParent('2', -1)"), true);
    assert.deepEqual(run("projectData.map((f) => f.wbs)"), ["2", "7"]);
    assert.equal(run("moveWithinParent('2', -1)"), false, "already first");
    run("moveWithinParent('7.1.2', -1)");
    assert.deepEqual(run("projectData[1].mainTasks[0].subtasks.map((s) => s.wbs)"), ["7.1.2", "7.1.1"]);
  });

  await test("a sub-task moves to another main task from the task dialog", () => {
    run("transactionalEdit((data) => data[0].mainTasks.push({ wbs: '2.1', name: 'Go live', subtasks: [] }))");
    run("openEditModal('Sub-task', '7.1.1')");
    value("mdParent", "2.1");
    run("saveModalTask()");
    assert.deepEqual(run("projectData[0].mainTasks[0].subtasks.map((s) => s.wbs)"), ["7.1.1"]);
    assert.equal(run("findSubtaskByWbs('7.1.2').pred"), "7.1.1", "dependency kept across parents");
  });

  await test("undo and redo restore data step by step", () => {
    const before = run("JSON.stringify(compactData(projectData))");
    run("inlineUpdateSubtask('7.1.1', 'days', '9')");
    assert.equal(run("findSubtaskByWbs('7.1.1').days"), 9);
    assert.equal(run("undo()"), true);
    assert.equal(run("JSON.stringify(compactData(projectData))"), before);
    assert.equal(run("redo()"), true);
    assert.equal(run("findSubtaskByWbs('7.1.1').days"), 9);
    assert.ok(run("auditLog[0].action === 'Redo'"));
  });

  await test("a failed edit records no undo step", () => {
    const depth = run("undoStack.length");
    assert.throws(() => run("inlineUpdateSubtask('7.1.1', 'start', '10/25/2026')"), /YYYY-MM-DD/);
    assert.equal(run("undoStack.length"), depth);
  });

  await test("versions accept non-Latin tags; restore and delete are undoable", async () => {
    value("verTagInput", "基线一");
    value("verAuthorInput", "PM");
    value("verNoteInput", "");
    run("confirmSaveVersion()");
    assert.equal(run("versionList[0].tag"), "基线一");
    run("inlineUpdateSubtask('7.1.1', 'pct', '80')");
    await run("restoreVersion('基线一')");
    assert.equal(run("findSubtaskByWbs('7.1.1').pct"), 25);
    run("undo()");
    assert.equal(run("findSubtaskByWbs('7.1.1').pct"), 80);
    await run("deleteVersion('基线一')");
    assert.equal(run("versionList.length"), 0);
    run("undo()");
    assert.equal(run("versionList.length"), 1);
  });

  await test("archived projects reject edits until restored", () => {
    run("toggleArchive()");
    assert.equal(run("projectMeta.archived"), true);
    assert.throws(() => run("inlineUpdateSubtask('7.1.1', 'pct', '10')"), /archived/);
    assert.equal(run("undo()"), false);
    run("toggleArchive()");
    run("inlineUpdateSubtask('7.1.1', 'pct', '10')");
    assert.equal(run("findSubtaskByWbs('7.1.1').pct"), 10);
  });

  await test("switching projects keeps the interface language and clears undo", () => {
    run("curLang = 'zh'; globalThis.firstId = projectId; addProject(newProject('Second'))");
    run("switchProject(firstId)");
    assert.equal(run("curLang"), "zh");
    assert.equal(run("undoStack.length"), 0);
    run("curLang = 'en'");
  });

  await test("deleting projects selects another project and never leaves the workspace empty", () => {
    const count = run("Object.keys(workspace.projects).length");
    run("removeProject(projectId)");
    assert.equal(run("Object.keys(workspace.projects).length"), count - 1);
    for (const id of run("Object.keys(workspace.projects)")) {
      ctx.target = id;
      run("removeProject(target)");
    }
    assert.equal(run("Object.keys(workspace.projects).length"), 1);
    assert.equal(run("projectMeta.name"), "Untitled project");
    assert.ok(JSON.parse(storage.get(run("WORKSPACE_KEY"))).projects[run("projectId")]);
  });

  await test("task modal recalculates lag on start edit, clears TBC pred start, hides main prio and allows fractional pct", () => {
    assert.match(html, /id="mdPct"[^>]*step="any"/);
    run(`addProject(newProject("Modal fixes", [
      {
        wbs: "1",
        name: "Phase 1",
        mainTasks: [
          {
            wbs: "1.1",
            name: "Main 1",
            subtasks: [
              { wbs: "1.1.1", name: "Alpha", pred: "", lag: 0, prio: 1, start: "2030-01-01", days: 4, pct: 25, group1: "Person A", group2: "", group3: "" },
              { wbs: "1.1.2", name: "Beta", pred: "1.1.1", lag: 0, prio: 2, start: "", days: 3, pct: 12.5, group1: "", group2: "Person B", group3: "" },
              { wbs: "1.1.3", name: "Gamma TBC", pred: "", lag: 0, prio: 3, start: "", days: null, pct: 0, group1: "", group2: "", group3: "" },
            ],
          },
        ],
      },
    ])); recalculateSchedule();`);

    run("openEditModal('Main Task', '1.1')");
    assert.equal(nodes.get("mdPrioWrap").hidden, true);
    assert.equal(nodes.get("mdSubtaskFields").hidden, true);

    run("openEditModal('Sub-task', '1.1.2')");
    assert.equal(nodes.get("mdPrioWrap").hidden, false);
    assert.equal(nodes.get("mdStart").value, "2030-01-05");
    value("mdStart", "2030-01-07");
    run("onModalStartOrDaysChange(true)");
    assert.equal(nodes.get("mdLag").value, "2");
    assert.equal(nodes.get("mdFinish").value, "2030-01-09");
    run("saveModalTask()");
    assert.equal(run("findSubtaskByWbs('1.1.2').lag"), 2);
    assert.equal(run("findSubtaskByWbs('1.1.2').start"), "2030-01-07");

    // Also persists derived lag if start is updated directly before save.
    run("openEditModal('Sub-task', '1.1.2')");
    value("mdStart", "2030-01-06");
    run("saveModalTask()");
    assert.equal(run("findSubtaskByWbs('1.1.2').lag"), 1);
    assert.equal(run("findSubtaskByWbs('1.1.2').start"), "2030-01-06");

    // Switching to a TBC predecessor clears start and finish.
    run("openEditModal('Sub-task', '1.1.2')");
    value("mdPred", "1.1.3");
    run("onModalPredChange()");
    assert.equal(nodes.get("mdStart").value, "");
    assert.equal(nodes.get("mdFinish").value, "");
  });

  await test("version tags increment minor integers past V1.9 and remember last author", () => {
    assert.equal(run("nextVersionTag([{ tag: 'V1.9' }])"), "V1.10");
    assert.equal(run("nextVersionTag([{ tag: 'V1.14' }, { tag: 'V1.9' }])"), "V1.15");
    run("versionList = [{ tag: 'V1.14', time: '2030-01-01 00:00:00', author: 'A', note: '', data: compactData(projectData) }]");
    run("openVersionModal()");
    assert.equal(nodes.get("verTagInput").value, "V1.15");
    value("verAuthorInput", "Alex Demo");
    run("confirmSaveVersion()");
    value("verAuthorInput", "PM");
    run("openVersionModal()");
    assert.equal(nodes.get("verTagInput").value, "V1.16");
    assert.equal(nodes.get("verAuthorInput").value, "Alex Demo");
  });

  await test("filters fall back when stale; cards, people view, baseline bounds and columns stay consistent", () => {
    run(`addProject(newProject("Views project", [
      {
        wbs: "1",
        name: "Phase 1",
        mainTasks: [
          {
            wbs: "1.1",
            name: "Main 1",
            subtasks: [
              { wbs: "1.1.1", name: "Design", pred: "", lag: 0, prio: 1, start: "2030-01-10", days: 4, pct: 50, group1: "Demo A", group2: "", group3: "" },
              { wbs: "1.1.2", name: "Build", pred: "1.1.1", lag: 2, prio: 2, start: "", days: 3, pct: 0, group1: "", group2: "Demo B", group3: "" },
            ],
          },
        ],
      },
      {
        wbs: "2",
        name: "Phase 2",
        mainTasks: [
          {
            wbs: "2.1",
            name: "Main 2",
            subtasks: [
              { wbs: "2.1.1", name: "Review", pred: "1.1.2", lag: -1, prio: 3, start: "", days: 2, pct: 0, group1: "Demo A", group2: "", group3: "" },
            ],
          },
        ],
      },
    ])); recalculateSchedule();`);

    // Stale filter values reset cleanly.
    value("fltFamily", "99");
    value("fltPerson", "Missing Person");
    value("fltRole", "group9");
    value("fltBaseline", "MissingTag");
    run("populateTopFilters()");
    assert.equal(nodes.get("fltFamily").value, "ALL");
    assert.equal(nodes.get("fltPerson").value, "ALL");
    assert.equal(nodes.get("fltRole").value, "ALL");
    assert.equal(nodes.get("fltBaseline").value, "NONE");

    // Cards view filters inner subtasks and renders signed Lag.
    value("fltPerson", "Demo B");
    run("renderMainTaskCards()");
    const cardHtml = nodes.get("mtCardsContainer").innerHTML;
    assert.ok(cardHtml.includes("1.1.2"));
    assert.ok(cardHtml.includes("1.1.1+2d"));
    assert.ok(!cardHtml.includes("1.1.1<"));

    // People view respects family/person/role filters and keeps column counts aligned.
    value("fltFamily", "2");
    value("fltPerson", "ALL");
    value("fltRole", "group1");
    run("renderPeopleView()");
    const sumHtml = nodes.get("peopleSummaryTable").innerHTML;
    const matHtml = nodes.get("raciMatrixTable").innerHTML;
    assert.ok(sumHtml.includes("Demo A"));
    assert.ok(!sumHtml.includes("Demo B"));
    assert.ok(matHtml.includes("2.1"));
    assert.ok(!matHtml.includes("1.1"));
    const thCount = (matHtml.match(/<thead>[\s\S]*<\/thead>/)[0].match(/<th>/g) || []).length;
    const tdCount = (matHtml.match(/<tbody>([\s\S]*?)<\/tr>/)[1].match(/<td[ >]/g) || []).length;
    assert.equal(tdCount, thCount);

    // Baseline bounds expand Gantt timeline; finish column widens only with active baseline; legend uses #b8b4a9.
    value("fltFamily", "ALL");
    value("fltPerson", "ALL");
    value("fltRole", "ALL");
    run("versionList = [{ tag: 'Base1', time: '2030-01-01 00:00:00', author: 'PM', note: '', data: compactData([{ wbs: '1', name: 'Phase 1', mainTasks: [{ wbs: '1.1', name: 'Main 1', subtasks: [{ wbs: '1.1.1', name: 'Design', pred: '', lag: 0, prio: 1, start: '2029-12-01', days: 5, pct: 0, group1: 'Demo A', group2: '', group3: '' }] }] }]) }]; populateTopFilters();");
    run("applyColumnLayout()");
    assert.ok(layoutTables[0]._colgroup.innerHTML.includes("width:104px"));
    run("setBaseline('Base1'); renderGanttAndTable();");
    assert.ok(layoutTables[0]._colgroup.innerHTML.includes("width:136px"));
    assert.ok(nodes.get("ganttCanvas").innerHTML.includes("gantt-bar-baseline"));
    assert.ok(nodes.get("ganttHeaderTrack").innerHTML.includes("2029"));

    run("__realApplyStaticI18n()");
    assert.ok(nodes.get("legendItemsBox").innerHTML.includes("#b8b4a9"));
    assert.ok(!nodes.get("legendItemsBox").innerHTML.includes("#9AABB8"));
  });

  console.log(checks + " workflow checks passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
