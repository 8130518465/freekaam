"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("/tmp/littlebloom-test/node_modules/jsdom");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const appMainSource = fs.readFileSync(path.join(root, "app-main.js"), "utf8");
const premiumSource = fs.readFileSync(path.join(root, "premium-experience.js"), "utf8");
const librarySource = fs.readFileSync(path.join(root, "learning-library.js"), "utf8");
const chapterDepthSource = fs.readFileSync(path.join(root, "chapter-depth.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
const worker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const config = fs.readFileSync(path.join(root, "runtime-config.js"), "utf8");
const privacy = fs.readFileSync(path.join(root, "privacy.html"), "utf8");
const schema = fs.readFileSync(path.join(root, "supabase/schema.sql"), "utf8").toLowerCase();
const deletion = fs.readFileSync(path.join(root, "supabase/functions/delete-littlebloom-account/index.ts"), "utf8");
const classJoin = fs.readFileSync(path.join(root, "supabase/functions/join-littlebloom-class/index.ts"), "utf8");

let appScript = appMainSource;
assert.ok(html.includes('<script src="./app-main.js"></script>'), "External same-origin app script is required");
assert.ok(html.includes('<script src="./premium-experience.js"></script>'), "Premium experience script is required");
assert.ok(html.includes('href="./premium-experience.css"'), "Premium experience stylesheet is required");
assert.ok(html.includes('href="./home-redesign.css"'), "Premium homepage redesign stylesheet is required");
assert.ok(html.includes('class="hero lb-hero"') && html.includes("lb-hero-character"), "Redesigned child-friendly homepage hero is required");
const closeAt = appScript.lastIndexOf("})();");
assert.ok(closeAt >= 0, "Application IIFE terminator not found");

const testHooks = "\nwindow.__LB_TEST__ = {\n" +
"  data: () => ({ activities, games, worksheets, stories, ageQuestionSets, learningLibrary, chapterDepth: window.LITTLEBLOOM_CHAPTER_DEPTH }),\n" +
"  state: () => state,\n" +
"  questions: () => quizQuestions,\n" +
"  setAge: age => { state.age = age; renderAll(); },\n" +
"  startActivity, answer, next, openStory, speak, printSheet, route, renderAll,\n" +
"  renderParent, renderCloudParent, renderTeacherCloud, renderStudyLibrary, openStudyLesson, completeStudyLesson, isStudyUnitComplete,\n" +
"  currentProgressSnapshot, addCloudChild, createClass, joinClass, revokeEnrolment,\n" +
"  save, submitAuth, sendPasswordReset,\n" +
"  setAuthMode(mode) { authMode = mode; renderAuthMode(); },\n" +
"  removeCloudChild,\n" +
"  setCloudContext(values) {\n" +
"    supa = values.client || null;\n" +
"    cloudUser = values.user || null;\n" +
"    cloudProfile = values.profile || null;\n" +
"    cloudChildren = values.children || [];\n" +
"    cloudClasses = values.classes || [];\n" +
"    cloudEnrolments = values.enrolments || [];\n" +
"    cloudRoster = values.roster || [];\n" +
"    cloudTeacherProgress = values.teacherProgress || [];\n" +
"    cloudChildProgress = values.childProgress || [];\n" +
"    activeCloudChildId = values.activeChildId || null;\n" +
"  },\n" +
"  disableCloudReload() { loadCloudData = async () => {}; }\n" +
"};\n";
appScript = appScript.slice(0, closeAt) + testHooks + appScript.slice(closeAt);
let withLibrary = html.replace('<script src="./learning-library.js"></script>', "<script>" + librarySource + "</script>");
withLibrary = withLibrary.replace('<script src="./chapter-depth.js"></script>', "<script>" + chapterDepthSource + "</script>");
const instrumentedHtml = withLibrary.replace('<script src="./app-main.js"></script>', "<script>" + appScript + "</script><script>" + premiumSource + "</script>");

let printCount = 0;
const spoken = [];
const dom = new JSDOM(instrumentedHtml, {
  runScripts: "dangerously",
  url: "https://littlebloom.test/",
  beforeParse(window) {
    window.LITTLEBLOOM_CONFIG = {};
    window.print = () => { printCount += 1; };
    window.scrollTo = () => {};
    window.confirm = () => true;
    window.prompt = () => "CANCEL";
    window.setTimeout = () => 1;
    window.clearTimeout = () => {};
    window.setInterval = () => 1;
    window.clearInterval = () => {};
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    window.speechSynthesis = {
      cancel() {},
      speak(utterance) { spoken.push(utterance.text); }
    };
  }
});

const { window } = dom;
const { document } = window;
const api = window.__LB_TEST__;
assert.ok(api, "LittleBloom application did not initialise");
const get = id => document.getElementById(id);

function makeMockClient() {
  const calls = [];
  const client = {
    auth: {
      async signOut() { calls.push({ table: "auth", operation: "signOut" }); return { error: null }; },
      async resetPasswordForEmail(email, options) { calls.push({ table: "auth", operation: "resetPasswordForEmail", email, options }); return { error: null }; },
      async updateUser(payload) { calls.push({ table: "auth", operation: "updateUser", payload }); return { data: { user: { id: "auth-test" } }, error: null }; },
      async signUp({ email, password, options }) { calls.push({ table: "auth", operation: "signUp", email, password, options }); return { data: { user: { id: "new-parent" }, session: null }, error: null }; },
      async resend(payload) { calls.push({ table: "auth", operation: "resend", payload }); return { error: null }; },
      async signInWithPassword({ email, password }) { calls.push({ table: "auth", operation: "signInWithPassword", email, password }); return { data: { user: { id: "auth-test" } }, error: null }; }
    },
    functions: { async invoke(name, options) { calls.push({ table: "functions", operation: name, args: options?.body }); return { data: { success: true }, error: null }; } },
    from(table) {
      let result = { data: [], error: null };
      const query = {
        insert(payload) {
          calls.push({ table, operation: "insert", payload });
          if (table === "classes") {
            result = { data: { id: "class-test", ...payload, is_active: true }, error: null };
          }
          return query;
        },
        update(payload) {
          calls.push({ table, operation: "update", payload });
          return query;
        },
        delete() {
          calls.push({ table, operation: "delete" });
          return query;
        },
        select() { return query; },
        eq(column, value) {
          calls.push({ table, operation: "eq", column, value });
          return query;
        },
        order() { return query; },
        limit() { return query; },
        in() { return query; },
        single() { return Promise.resolve(result); },
        maybeSingle() { return Promise.resolve({ data: null, error: null }); },
        then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); }
      };
      return query;
    },
    async rpc(name, args) {
      calls.push({ table: "rpc", operation: name, args });
      return { data: [], error: null };
    }
  };
  return { client, calls };
}

async function run() {
  // Markup and PWA basics.
  const ids = [...document.querySelectorAll("[id]")].map(el => el.id);
  assert.equal(new Set(ids).size, ids.length, "Duplicate DOM IDs found");
  assert.ok(get("view-world"), "Adventure World page did not render");
  assert.equal(get("lbWorldGrid").querySelectorAll("[data-lb-game]").length, 5, "Five adventure worlds should render");
  assert.equal(get("lbGameGrid").querySelectorAll("[data-lb-game]").length, 5, "Five distinct mini-games should render");
  assert.equal(manifest.name, "LittleBloom — Big Little Discoveries");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.match(worker, /littlebloom-static-v13/);
  assert.match(worker, /premium-experience\.js/);
  assert.match(worker, /premium-experience\.css/);
  assert.match(worker, /chapter-depth\.js/);
  assert.match(worker, /learning-library\.js/);
  assert.doesNotMatch(config.replace(/\/\/.*$/gm, ""), /service_role|sb_secret/i, "A server-side secret must never be in browser config");
  assert.match(privacy, /Privacy & child safety/i);
  const cspMeta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i);
  assert.ok(cspMeta, "Content Security Policy is required");
  assert.doesNotMatch(cspMeta[1], /script-src[^;]*unsafe-inline/i);
  assert.match(cspMeta[1], /object-src 'none'/);
  assert.match(cspMeta[1], /base-uri 'self'/);
  assert.ok(cspMeta[1].includes("https://esm.sh"));
  assert.ok(cspMeta[1].includes("https://arjhqgclqpgvukiqkrkf.supabase.co"));
  assert.ok(html.includes('<script src="./app-main.js"></script>'));
  assert.equal((appMainSource.match(/escapeText\(c\.avatar\|\|"🦊"\)/g) || []).length, 2, "Both cloud avatar outputs must be escaped");
  assert.match(privacy, /parent-approved/i);
  assert.match(deletion, /DELETE MY ACCOUNT/);
  assert.match(deletion, /getUser\(token\)/);
  for (const marker of [
    "enable row level security",
    "grant select, delete on public.class_enrolments",
    "children_select_parent_or_consented_teacher",
    "progress_select_parent_or_consented_teacher",
    "drop function if exists public.join_class_with_child",
    "children_avatar_safe"
  ]) {
    assert.ok(schema.includes(marker), "Database safeguard missing: " + marker);
  }

  assert.doesNotMatch(schema, /create\s+(or replace\s+)?function\s+public\.join_class_with_child/i, "A browser-callable join RPC must not remain");
  assert.match(classJoin, /getUser\(token\)/, "The class-join function must verify the JWT user");
  assert.match(classJoin, /body\.consent !== true/, "The class-join function must require explicit consent");
  assert.match(classJoin, /parent\?\.role !== "parent"/, "The class-join function must require a parent account");
  assert.match(classJoin, /child\.parent_id !== parentId/, "The class-join function must verify child ownership");
  assert.match(classJoin, /teacher\?\.role !== "teacher"/, "The class-join function must verify the teacher role");
  assert.match(classJoin, /\.eq\("is_active", true\)/, "The class-join function must reject inactive classrooms");
  assert.match(classJoin, /upsert\(/, "The class-join function must save the approved enrolment");
  assert.match(classJoin, /APP_ORIGIN/, "The class-join function must restrict CORS to the app origin");

  const data = api.data();
  assert.equal(data.activities.length, 8, "Expected eight learning activities");
  assert.ok(data.worksheets.length >= 5, "Expected multiple printable worksheets");
  assert.equal(data.stories.length, 3, "Expected three original stories");
  assert.ok(data.games.length >= 4, "Expected at least four games");
  assert.equal(data.learningLibrary.length, 5, "Expected five study subject groups");
  const allStudyUnits = data.learningLibrary.flatMap(course => course.units);
  assert.equal(allStudyUnits.length, 15, "Expected fifteen guided study topics");
  const ageOrder = { "3-4": 0, "5-6": 1, "7-8": 2 };
  for (const course of data.learningLibrary) {
    assert.ok(course.units.length >= 2, "Study subject is too small: " + course.subject);
    for (const unit of course.units) {
      const depth = data.chapterDepth[unit.id];
      assert.ok(depth && depth.sections?.length >= 8, "Full multi-part chapter sequence missing: " + unit.id);
      assert.ok(depth.terms?.length >= 3, "Chapter vocabulary missing: " + unit.id);
      assert.ok(depth.mistakes?.length >= 2, "Common-mistake guidance missing: " + unit.id);
      for (const age of ["3-4", "5-6", "7-8"]) {
        const visibleSections = depth.sections.filter(item => ageOrder[item.minAge || "3-4"] <= ageOrder[age]);
        const visiblePractice = depth.practice.filter(item => ageOrder[item.minAge || "3-4"] <= ageOrder[age]);
        const visibleQuiz = depth.quiz.filter(item => ageOrder[item.minAge || "3-4"] <= ageOrder[age]);
        assert.ok(visibleSections.length >= (age === "3-4" ? 3 : age === "5-6" ? 6 : 8), "Age-appropriate full chapter sequence missing: " + unit.id + "/" + age);
        assert.ok(visiblePractice.length >= 2, "Extended chapter practice missing: " + unit.id + "/" + age);
        assert.ok(visibleQuiz.length >= 3, "Chapter check missing: " + unit.id + "/" + age);
      }
      for (const age of ["3-4", "5-6", "7-8"]) {
        const lesson = unit.levels[age];
        assert.ok(lesson, "Missing age level: " + unit.id + "/" + age);
        assert.ok(lesson.goal?.length === 2, "Missing bilingual lesson goal: " + unit.id + "/" + age);
        assert.ok(lesson.teach?.length >= 3, "Lesson needs step-by-step teaching: " + unit.id + "/" + age);
        assert.ok(lesson.examples?.length >= 2, "Lesson needs worked examples: " + unit.id + "/" + age);
        assert.ok(lesson.practice?.length >= 2, "Lesson needs independent practice: " + unit.id + "/" + age);
        assert.ok(lesson.remember?.length === 2, "Lesson needs a bilingual recap: " + unit.id + "/" + age);
      }
    }
  }
  assert.ok(data.chapterDepth["swar-vyanjan"].sections.length >= 12, "Hindi Swar-Vyanjan must be a full multi-part chapter");
  assert.ok(data.chapterDepth["matras"].sections.length >= 9, "Hindi Matras must cover multiple lesson areas");
  assert.ok(data.chapterDepth["hindi-reading"].sections.length >= 9, "Hindi reading must cover multiple lesson areas");
  const ageBands = ["3-4", "5-6", "7-8"];

  // Every chapter opens with age-appropriate depth, vocabulary, practice and a chapter check.
  for (const age of ageBands) {
    api.setAge(age);
    assert.equal(get("studyLibraryGrid").querySelectorAll("[data-study-lesson]").length, 15);
    assert.equal(get("studyLibraryGrid").querySelectorAll(".study-art").length, 15, "Every chapter needs an illustrated premium art panel");
    assert.ok(get("studyLibraryGrid").querySelector(".study-progress-track"), "Study cards must show their progress indicator");
    assert.ok(get("studyLibraryGrid").querySelector(".study-level-tag"), "Study cards must show the age-adaptive level label");
    for (const unit of allStudyUnits) {
      api.openStudyLesson(unit.id);
      const band = unit.levels[age];
      const reader = get("studyLessonContent").textContent;
      assert.equal(get("studyLessonTitle").textContent, unit.title);
      assert.ok(reader.includes(band.teach[0][0]) || reader.includes(band.teach[0][1]), "Lesson explanation missing: " + unit.id + "/" + age);
      assert.ok(reader.includes(band.examples[0][0]) || reader.includes(band.examples[0][1]), "Lesson example missing: " + unit.id + "/" + age);
      assert.ok(reader.includes(band.practice[0][0]) || reader.includes(band.practice[0][1]), "Lesson practice missing: " + unit.id + "/" + age);
      const depth = data.chapterDepth[unit.id];
      const visibleSections = depth.sections.filter(item => ageOrder[item.minAge || "3-4"] <= ageOrder[age]);
      const visibleQuiz = depth.quiz.filter(item => ageOrder[item.minAge || "3-4"] <= ageOrder[age]);
      assert.equal(get("studyLessonContent").querySelectorAll(".study-chapter-part").length, visibleSections.length);
      assert.equal(get("studyLessonContent").querySelectorAll(".study-check").length, visibleQuiz.length);
      assert.ok(reader.includes("Chapter explained in detail") || reader.includes("अध्याय की पूरी व्याख्या"));
      get("studyLessonModal").classList.remove("open");
    }
  }
  api.state().lang = "hi";
  api.setAge("7-8");
  api.openStudyLesson("swar-vyanjan");
  const hindiChapterText = get("studyLessonContent").textContent;
  assert.ok(hindiChapterText.includes("स्वर"), "Hindi lesson text did not render");
  assert.ok(hindiChapterText.includes("व्यंजन के पाँच वर्ग"), "Swar-Vyanjan consonant groups are missing");
  assert.ok(hindiChapterText.includes("संयुक्ताक्षर"), "Swar-Vyanjan conjunct letters are missing");
  assert.ok(hindiChapterText.includes("छोटा परिचय"), "Three foundation ideas must be labelled as an introduction, not the full chapter");
  get("studyLessonModal").classList.remove("open");
  api.state().lang = "en";

  // Every activity must start, render four questions, accept answers and award stars
  // for each supported age band.
  let expectedHistory = 0;
  for (const age of ageBands) {
    api.setAge(age);
    for (const activity of data.activities) {
      const bank = data.ageQuestionSets[activity.id]?.[age];
      assert.ok(Array.isArray(bank) && bank.length >= 3, "Question bank missing: " + activity.id + "/" + age);
      api.startActivity(activity.id);
      assert.ok(get("quizModal").classList.contains("open"), "Quiz did not open: " + activity.id);
      const questions = api.questions();
      assert.equal(questions.length, Math.min(4, bank.length), "Question count mismatch: " + activity.id + "/" + age);
      for (let i = 0; i < questions.length; i += 1) {
        const question = api.questions()[i];
        const button = [...document.querySelectorAll(".answer")].find(el => el.textContent === question[1]);
        assert.ok(button, "Correct answer option not rendered for " + activity.id + "/" + age);
        api.answer(question[1], button);
        api.next();
      }
      assert.ok(!get("quizModal").classList.contains("open"), "Quiz did not finish: " + activity.id + "/" + age);
      expectedHistory += 1;
      assert.equal(api.state().history.length, expectedHistory);
    }
  }
  assert.equal(api.state().stars, expectedHistory * 3, "Star reward total is incorrect");
  assert.equal(api.currentProgressSnapshot().lessons, expectedHistory);
  assert.equal(api.currentProgressSnapshot().stars, expectedHistory * 3);
  const experience = window.LittleBloomExperience;
  assert.ok(experience, "Premium mini-game experience did not initialise");
  experience.start("letter-lab");
  for (let i = 0; i < 5; i += 1) {
    const gameState = experience.state();
    await experience.choose(gameState.rounds[gameState.index].answer);
    await experience.next();
  }
  assert.ok(experience.state()?.done, "Mini-game should finish after five rounds");
  assert.ok(api.currentProgressSnapshot().stars > expectedHistory * 3, "Mini-game completion should award progress stars");
  experience.close();
  // Exercise every quiz-style mini-game and verify each one can be completed.
  for (const gameId of ["number-safari", "pattern-train", "color-lab"]) {
    experience.start(gameId);
    for (let i = 0; i < 5; i += 1) {
      const gameState = experience.state();
      await experience.choose(gameState.rounds[gameState.index].answer);
      await experience.next();
    }
    assert.ok(experience.state()?.done, gameId + " should finish after five rounds");
    experience.close();
  }
  // Match all six pairs in the memory game; every card must be reachable.
  experience.start("memory-garden");
  const memoryCards = experience.state().cards;
  const pairIndexes = new Map();
  memoryCards.forEach((key, index) => {
    if (!pairIndexes.has(key)) pairIndexes.set(key, []);
    pairIndexes.get(key).push(index);
  });
  for (const indexes of pairIndexes.values()) {
    assert.equal(indexes.length, 2, "Memory deck must contain two copies of each picture");
    experience.flip(indexes[0]);
    experience.flip(indexes[1]);
  }
  assert.ok(experience.state()?.done, "Memory game should complete after six matched pairs");
  experience.close();
  assert.equal(get("starCount").textContent, String(api.currentProgressSnapshot().stars));

  // Learning search, category filter and game cards.
  get("learnSearch").value = "Hindi";
  get("learnFilter").value = "all";
  api.renderAll();
  api.route("learn");
  assert.ok(get("learnGrid").textContent.includes("Hindi Swar Garden"));
  get("learnSearch").value = "";
  get("learnFilter").value = "Maths";
  api.renderAll();
  assert.equal(get("learnGrid").querySelectorAll("[data-activity]").length, 2);
  api.route("games");
  assert.equal(get("gamesGrid").querySelectorAll("[data-activity]").length, data.games.length);
  for (const game of data.games) {
    assert.ok(data.activities.some(activity => activity.id === game.id), "Game points to a missing activity: " + game.id);
  }

  // All original stories open and use the device speech synthesis API.
  for (const story of data.stories) {
    api.openStory(story.id);
    assert.equal(get("storyTitle").textContent, story.title);
    assert.ok(get("storyBody").textContent.length > 20, "Story text is empty: " + story.id);
    api.speak();
  }
  assert.equal(spoken.length, data.stories.length);
  assert.equal(api.state().storiesRead.length, data.stories.length);
  api.route("parent");
  assert.match(get("badgeGrid").textContent, /Story lover/);
  assert.match(get("badgeGrid").textContent, /Unlocked/);

  // Every worksheet builds printable content.
  const initialPrintCount = printCount;
  for (const sheet of data.worksheets) {
    api.printSheet(sheet.id);
    assert.ok(get("printArea").innerHTML.includes(sheet.title), "Printable content missing: " + sheet.id);
  }
  assert.equal(printCount - initialPrintCount, data.worksheets.length);

  // Completing a study lesson saves local progress and does not award game stars.
  const lessonStarsBefore = api.state().stars;
  const lessonCountBefore = api.currentProgressSnapshot().lessons;
  api.openStudyLesson("add-subtract");
  await api.completeStudyLesson();
  assert.ok(api.isStudyUnitComplete("add-subtract"));
  assert.equal(api.currentProgressSnapshot().lessons, lessonCountBefore + 1);
  assert.equal(api.state().stars, lessonStarsBefore);
  assert.ok(api.state().studyCompleted.includes("add-subtract"));
  assert.match(get("studyCompletionStatus").textContent, /Great work/);

  // Parent dashboard shows local-vs-cloud storage honestly.
  api.route("parent");
  assert.match(get("parentStorageNote").textContent, /stays in this browser/i);

  // Local profile saves remain device-only when no cloud child is selected.
  get("childName").value = "Little Learner QA";
  get("childAge").value = "5-6";
  get("saveProfile").click();
  assert.equal(api.state().name, "Little Learner QA");
  assert.equal(JSON.parse(window.localStorage.getItem("littlebloom.v1")).name, "Little Learner QA");

  // Signup, reset-email request and recovery are exercised without sending a real email.
  const { client: authClient, calls: authCalls } = makeMockClient();
  window.LITTLEBLOOM_CONFIG.url = "https://littlebloom.test.supabase.co";
  window.LITTLEBLOOM_CONFIG.publishableKey = "sb_publishable_test";
  api.setCloudContext({ client: authClient, user: { id: "auth-test" }, profile: { id: "auth-test", role: "parent" } });
  api.setAuthMode("signup");
  get("authEmail").value = "parent@example.test";
  get("authName").value = "Test Parent";
  get("authRole").value = "parent";
  get("adultConsent").checked = true;
  get("authPassword").value = "WeakPass#1";
  await api.submitAuth();
  assert.equal(authCalls.filter(call => call.table === "auth" && call.operation === "signUp").length, 0, "Weak signup passwords must be rejected before calling Auth");
  assert.match(get("authFeedback").textContent, /12 characters/i);
  get("authPassword").value = "StrongLittleBloom#2026";
  await api.submitAuth();
  const signupCall = authCalls.find(call => call.table === "auth" && call.operation === "signUp");
  assert.ok(signupCall, "Valid adult signup must call Supabase Auth");
  assert.equal(signupCall.options.emailRedirectTo, "https://littlebloom.test");
  assert.equal(signupCall.options.data.preferred_role, "parent");

  api.setAuthMode("signin");
  await api.sendPasswordReset();
  const resetCall = authCalls.find(call => call.table === "auth" && call.operation === "resetPasswordForEmail");
  assert.equal(resetCall.email, "parent@example.test");
  assert.equal(resetCall.options.redirectTo, "https://littlebloom.test");

  api.setAuthMode("recovery");
  get("authPassword").value = "StrongLittleBloom#2026";
  await api.submitAuth();
  const recoveryCall = authCalls.find(call => call.table === "auth" && call.operation === "updateUser");
  assert.equal(recoveryCall.payload.password, "StrongLittleBloom#2026");

  // Cloud-profile mode: dashboard reflects synced activity and editing changes the
  // selected cloud child's record, not just local storage.
  const { client, calls } = makeMockClient();
  const guestStorageBeforeCloud = window.localStorage.getItem("littlebloom.v1");
  api.setCloudContext({
    client,
    user: { id: "parent-test" },
    profile: { id: "parent-test", role: "parent", display_name: "Test Parent" },
    children: [{ id: "child-test", display_name: "Test Child", age_band: "5-6", avatar: "🦊" }],
    activeChildId: "child-test",
    childProgress: [{ activity_id: "numbers", subject: "Maths", stars: 3, score: 100, duration_minutes: 5, completed_at: "2026-12-09T06:18:32Z" }]
  });
  api.disableCloudReload();
  api.state().name = "Private Cloud Child";
  api.save();
  assert.equal(window.localStorage.getItem("littlebloom.v1"), guestStorageBeforeCloud, "Signed-in child profile/progress must not be written to guest browser storage");
  assert.ok(!window.localStorage.getItem("littlebloom.v1").includes("Private Cloud Child"), "Cloud child nickname must not be persisted in the local progress key");
  api.state().name = "Little Learner QA";
  api.renderAll();
  api.route("parent");
  const cloudSnapshot = api.currentProgressSnapshot();
  assert.equal(cloudSnapshot.cloudMode, true);
  assert.equal(cloudSnapshot.stars, 3);
  assert.equal(cloudSnapshot.lessons, 1);
  assert.match(get("parentStorageNote").textContent, /synced to this child's cloud profile/i);

  api.openStory(data.stories[0].id);
  await new Promise(resolve => setImmediate(resolve));
  const storyInsert = calls.find(call => call.table === "activity_completions" && call.operation === "insert" && call.payload.activity_id === "story:" + data.stories[0].id);
  assert.ok(storyInsert, "Story reading was not queued for cloud sync");
  assert.equal(storyInsert.payload.child_id, "child-test");
  assert.equal(storyInsert.payload.stars, 0);

  api.openStudyLesson("body-senses");
  await api.completeStudyLesson();
  const lessonCloudInsert = calls.find(call => call.table === "activity_completions" && call.operation === "insert" && call.payload.activity_id === "lesson_body-senses");
  assert.ok(lessonCloudInsert, "Study lesson completion was not synced to the selected cloud child");
  assert.equal(lessonCloudInsert.payload.child_id, "child-test");
  assert.equal(lessonCloudInsert.payload.subject, "World");
  assert.ok(api.isStudyUnitComplete("body-senses"));

  get("childName").value = "Updated Child";
  get("childAge").value = "7-8";
  get("saveProfile").click();
  await new Promise(resolve => setImmediate(resolve));
  const profileUpdate = calls.find(call => call.table === "children" && call.operation === "update");
  assert.equal(JSON.stringify(profileUpdate?.payload), JSON.stringify({ display_name: "Updated Child", age_band: "7-8" }));
  assert.equal(api.state().age, "7-8");

  // Parent child rendering escapes nicknames and displays the selected child.
  api.setCloudContext({
    client,
    user: { id: "parent-test" },
    profile: { id: "parent-test", role: "parent" },
    children: [{ id: "child-test", display_name: "<img src=x>", age_band: "7-8", avatar: "<img src=x onerror=alert(1)>" }],
    activeChildId: "child-test",
    childProgress: [{ activity_id: "numbers", subject: "Maths", stars: 3, score: 100, duration_minutes: 5, completed_at: "2026-12-09T06:18:32Z" }]
  });
  api.renderCloudParent();
  assert.ok(get("cloudChildrenList").innerHTML.includes("&lt;img"));
  assert.ok(!get("cloudChildrenList").querySelector("img"));
  assert.ok(get("cloudChildrenList").textContent.includes("<img src=x onerror=alert(1)>"));

  // Child creation is parent-only and carries the selected age group and guardian consent.
  get("cloudChildName").value = "New Learner";
  get("cloudChildAge").value = "3-4";
  get("childGuardianConsent").checked = true;
  await api.addCloudChild();
  const childInsert = calls.find(call => call.table === "children" && call.operation === "insert");
  assert.equal(childInsert?.payload.parent_id, "parent-test");
  assert.equal(childInsert?.payload.display_name, "New Learner");
  assert.equal(childInsert?.payload.age_band, "3-4");

  // Teacher class creation produces a private ten-character join code.
  api.setCloudContext({
    client,
    user: { id: "teacher-test" },
    profile: { id: "teacher-test", role: "teacher" },
    classes: []
  });
  get("newClassName").value = "QA Classroom";
  await api.createClass();
  const classInsert = calls.find(call => call.table === "classes" && call.operation === "insert");
  assert.equal(classInsert?.payload.teacher_id, "teacher-test");
  assert.match(classInsert?.payload.join_code || "", /^[A-HJ-NP-Z2-9]{10}$/);

  // Parent classroom join cannot submit without guardian consent and uses only the JWT-verified Edge Function.
  api.setCloudContext({
    client,
    user: { id: "parent-test" },
    profile: { id: "parent-test", role: "parent" },
    children: [{ id: "child-test", display_name: "Test Child", age_band: "7-8" }],
    activeChildId: "child-test"
  });
  get("activeChildSelect").innerHTML = '<option value="child-test">Test Child</option>';
  get("activeChildSelect").value = "child-test";
  get("joinClassCode").value = "ABCDEFG234";
  get("shareConsent").checked = false;
  await api.joinClass();
  assert.equal(calls.filter(call => call.table === "functions" && call.operation === "join-littlebloom-class").length, 0, "Class join must not submit without parent consent");
  get("shareConsent").checked = true;
  await api.joinClass();
  const joinCall = calls.find(call => call.table === "functions" && call.operation === "join-littlebloom-class");
  assert.equal(joinCall?.args?.joinCode, "ABCDEFG234");
  assert.equal(joinCall?.args?.childId, "child-test");
  assert.equal(joinCall?.args?.consent, true);
  assert.equal(calls.filter(call => call.table === "rpc").length, 0, "Class join must not use a browser-callable RPC");

  // Parent can stop sharing; deletion stays scoped to a selected enrolment.
  await api.revokeEnrolment("enrolment-test");
  assert.ok(calls.some(call => call.table === "class_enrolments" && call.operation === "delete"));
  assert.ok(calls.some(call => call.table === "class_enrolments" && call.operation === "eq" && call.value === "enrolment-test"));

  // Teacher roster contains only approved classroom children and summaries.
  api.setCloudContext({
    client,
    user: { id: "teacher-test" },
    profile: { id: "teacher-test", role: "teacher" },
    classes: [{ id: "class-test", name: "QA Classroom", join_code: "ABCDEFG234", is_active: true }],
    enrolments: [{ child_id: "child-test", consent_status: "approved" }],
    roster: [{ id: "child-test", display_name: "Test Child", age_band: "7-8", avatar: "<img src=x onerror=alert(1)>" }],
    teacherProgress: [{ child_id: "child-test", stars: 3, score: 100 }]
  });
  api.renderTeacherCloud();
  assert.ok(get("teacherClassesList").textContent.includes("QA Classroom"));
  assert.ok(get("teacherClassesList").textContent.includes("ABCDEFG234"));
  assert.ok(get("teacherRoster").textContent.includes("Test Child"));
  assert.ok(get("teacherRoster").textContent.includes("Parent-approved sharing"));
  assert.ok(get("teacherRoster").textContent.includes("<img src=x onerror=alert(1)>"));
  assert.equal(get("teacherRoster").querySelectorAll("img").length, 0);

  console.log("LittleBloom smoke tests passed:");
  console.log("- " + data.activities.length + " activities × " + ageBands.length + " age bands (" + expectedHistory + " completed quiz flows)");
  console.log("- " + data.games.length + " games, " + data.stories.length + " stories, " + data.worksheets.length + " printable worksheets");
  console.log("- Local profile, cloud progress, child editing, parent consent and teacher classroom flows");
  console.log("- " + allStudyUnits.length + " full bilingual chapters × 3 age bands (" + allStudyUnits.length * 3 + " chapter guides)");
  console.log("- Deep chapter sections, key words, common mistakes, extended practice and revealable chapter checks across all age bands");
  console.log("- Study reader, examples, Hindi text and local/cloud completion tracking");
  console.log("- PWA manifest, service-worker cache, privacy page and database safeguards");
  window.close();
}

run().catch(error => {
  console.error(error);
  window.close();
  process.exitCode = 1;
});
