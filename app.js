const $ = (id) => document.getElementById(id);
let selectedLevel = "B1";
let currentResult = null;

const sampleText = `Climate change is one of the most significant challenges facing the world today. Human activities, particularly the burning of fossil fuels and deforestation, have increased the concentration of greenhouse gases in the atmosphere. As a result, global temperatures are rising, weather patterns are changing, and ecosystems are under pressure. Governments, businesses, and individuals all have a role to play in reducing emissions and adapting to the effects of climate change.`;

$("sourceText").addEventListener("input", () => {
  $("charCount").textContent = `${$("sourceText").value.length.toLocaleString()} / 12,000 characters`;
});
$("clearBtn").addEventListener("click", () => {
  $("sourceText").value = "";
  $("sourceText").dispatchEvent(new Event("input"));
  $("sourceText").focus();
});
$("sampleBtn").addEventListener("click", () => {
  $("sourceText").value = sampleText;
  $("sourceText").dispatchEvent(new Event("input"));
});
document.querySelectorAll(".level-card").forEach(button => {
  button.addEventListener("click", () => {
    selectedLevel = button.dataset.level;
    document.querySelectorAll(".level-card").forEach(b => b.classList.toggle("selected", b === button));
  });
});

function showState(state) {
  $("emptyState").hidden = state !== "empty";
  $("loadingState").hidden = state !== "loading";
  $("resultContent").hidden = state !== "result";
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function renderResult(data) {
  currentResult = data;
  $("resultLevel").textContent = selectedLevel;
  $("resultTitle").textContent = data.title || "Adapted reading";
  $("adaptedText").textContent = data.adapted_text || "";
  $("vocabularyList").innerHTML = (data.vocabulary || []).map(item =>
    `<div class="vocab-item"><strong>${escapeHtml(item.word)}</strong><p>${escapeHtml(item.definition)}${item.example ? " · " + escapeHtml(item.example) : ""}</p></div>`
  ).join("") || "<p>No vocabulary items were generated.</p>";
  $("questionsList").innerHTML = (data.questions || []).map((q, i) =>
    `<div class="question-card" data-question="${i}"><strong>${i+1}. ${escapeHtml(q.question)}</strong>${(q.options || []).map((option, j) =>
      `<label class="answer-option"><input type="radio" name="q${i}" value="${j}"><span>${escapeHtml(option)}</span></label>`
    ).join("")}</div>`
  ).join("") || "<p>No questions were generated.</p>";
  $("quizFeedback").textContent = "";
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === "reading"));
  showTab("reading");
  showState("result");
}
function showTab(name) {
  ["reading","vocabulary","practice"].forEach(tab => {
    $(`${tab}Tab`).hidden = tab !== name;
  });
}
document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === button));
  showTab(button.dataset.tab);
}));

$("adaptBtn").addEventListener("click", async () => {
  const text = $("sourceText").value.trim();
  $("errorBox").hidden = true;
  if (text.length < 40) {
    $("errorBox").textContent = "Please enter an English text of at least 40 characters.";
    $("errorBox").hidden = false;
    return;
  }
  const button = $("adaptBtn");
  button.disabled = true;
  button.innerHTML = "<span>✦</span> Working on your adaptation...";
  showState("loading");
  try {
    const response = await fetch("/api/adapt", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({text, level:selectedLevel})
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "The adaptation could not be completed.");
    renderResult(payload);
  } catch (error) {
    showState("empty");
    $("errorBox").textContent = error.message.includes("Failed to fetch")
      ? "The AI service is not connected yet. Deploy the site and add your Gemini API key as GEMINI_API_KEY in the hosting environment."
      : error.message;
    $("errorBox").hidden = false;
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>✦</span> Adapt my text <span class='button-arrow'>→</span>";
  }
});

$("checkAnswers").addEventListener("click", () => {
  if (!currentResult?.questions?.length) return;
  let correct = 0, answered = 0;
  currentResult.questions.forEach((q, i) => {
    const selected = document.querySelector(`input[name="q${i}"]:checked`);
    if (selected) {
      answered++;
      if (Number(selected.value) === Number(q.correct_index)) correct++;
    }
  });
  $("quizFeedback").textContent = `You answered ${answered} of ${currentResult.questions.length} questions. Correct answers: ${correct}.`;
});
$("copyBtn").addEventListener("click", async () => {
  if (!currentResult?.adapted_text) return;
  try {
    await navigator.clipboard.writeText(currentResult.adapted_text);
    $("copyBtn").textContent = "Copied!";
    setTimeout(() => $("copyBtn").textContent = "Copy adapted text", 1600);
  } catch {
    $("copyBtn").textContent = "Copy unavailable";
  }
});
