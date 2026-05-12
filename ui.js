window.JobSearchUI = (() => {
  const elements = {
    resumeInput: document.querySelector("#resumeInput"),
    jobsInput: document.querySelector("#jobsInput"),
    analyzeBtn: document.querySelector("#analyzeBtn"),
    loadSampleBtn: document.querySelector("#loadSampleBtn"),
    sortMode: document.querySelector("#sortMode"),
    resultsList: document.querySelector("#resultsList"),
    insights: document.querySelector("#insights"),
    targetRole: document.querySelector("#targetRole"),
    locationPref: document.querySelector("#locationPref"),
    minimumMatch: document.querySelector("#minimumMatch"),
    minimumMatchValue: document.querySelector("#minimumMatchValue"),
    resumeFile: document.querySelector("#resumeFile"),
    jobsFile: document.querySelector("#jobsFile"),
    resumeStatus: document.querySelector("#resumeStatus"),
    jobsStatus: document.querySelector("#jobsStatus"),
    tailoredPanel: document.querySelector("#tailoredPanel"),
    tailoredMeta: document.querySelector("#tailoredMeta"),
    tailoredPreview: document.querySelector("#tailoredPreview"),
    downloadDocBtn: document.querySelector("#downloadDocBtn"),
    downloadTxtBtn: document.querySelector("#downloadTxtBtn"),
    template: document.querySelector("#jobCardTemplate")
  };

  let currentTailoredResume = null;
  let tailorHandler = () => {};

  function resetPage() {
    currentTailoredResume = null;
    elements.resumeInput.value = "";
    elements.jobsInput.value = "";
    elements.targetRole.value = "";
    elements.locationPref.value = "";
    elements.minimumMatch.value = "35";
    elements.minimumMatchValue.textContent = "35%";
    elements.sortMode.value = "score";
    elements.resumeFile.value = "";
    elements.jobsFile.value = "";
    elements.resumeStatus.textContent = "";
    elements.jobsStatus.textContent = "";
    elements.resumeStatus.classList.remove("error");
    elements.jobsStatus.classList.remove("error");
    elements.resultsList.innerHTML = "";
    elements.insights.textContent = "Add a resume and job descriptions, then run the analysis.";
    elements.tailoredPanel.hidden = true;
    elements.tailoredMeta.textContent = "";
    elements.tailoredPreview.innerHTML = "";
    updateSummary({ skills: [] }, []);
  }

  function bindEvents({ onAnalyze, onLoadSamples, onFileUpload, onRender, onTailor }) {
    tailorHandler = onTailor;

    elements.minimumMatch.addEventListener("input", () => {
      elements.minimumMatchValue.textContent = `${elements.minimumMatch.value}%`;
      onRender();
    });

    elements.loadSampleBtn.addEventListener("click", onLoadSamples);
    elements.analyzeBtn.addEventListener("click", onAnalyze);
    elements.sortMode.addEventListener("change", onRender);
    elements.resumeFile.addEventListener("change", (event) => onFileUpload(event, "resume"));
    elements.jobsFile.addEventListener("change", (event) => onFileUpload(event, "jobs"));
    elements.downloadDocBtn.addEventListener("click", () => downloadTailoredResume("doc"));
    elements.downloadTxtBtn.addEventListener("click", () => downloadTailoredResume("txt"));
  }

  function getInputs() {
    return {
      resume: elements.resumeInput.value.trim(),
      jobs: elements.jobsInput.value,
      targetRole: elements.targetRole.value,
      locationPref: elements.locationPref.value
    };
  }

  function setSampleJobs(sampleJobs) {
    elements.jobsInput.value = sampleJobs;
  }

  function setUploadedText(fileKind, content, fileName) {
    const target = fileKind === "resume" ? elements.resumeInput : elements.jobsInput;
    const status = fileKind === "resume" ? elements.resumeStatus : elements.jobsStatus;

    target.value = content;
    status.classList.remove("error");
    status.textContent = content
      ? `${fileKind === "resume" ? "Resume" : "Jobs"} loaded from ${fileName}.`
      : `${fileName} was empty.`;
  }

  function showUploadReading(fileKind, fileName) {
    const status = fileKind === "resume" ? elements.resumeStatus : elements.jobsStatus;
    status.classList.remove("error");
    status.textContent = `Reading ${fileName}...`;
  }

  function showUploadError(fileKind, message) {
    const status = fileKind === "resume" ? elements.resumeStatus : elements.jobsStatus;
    status.classList.add("error");
    status.textContent = message;
  }

  function clearFileInput(fileKind) {
    const input = fileKind === "resume" ? elements.resumeFile : elements.jobsFile;
    input.value = "";
  }

  function showSampleJobsLoaded() {
    elements.jobsStatus.classList.remove("error");
    elements.jobsStatus.textContent = "Sample jobs loaded so recommendations can run immediately.";
  }

  function showNeedsResume() {
    elements.resultsList.innerHTML = "";
    elements.insights.textContent = "Upload or paste a resume to start the analysis.";
  }

  function showNeedsJobs() {
    elements.resultsList.innerHTML = "";
    elements.insights.textContent = "Add job descriptions or click Samples to create recommendations.";
  }

  function updateSummary(profile, results) {
    document.querySelector("#resumeSkillCount").textContent = profile.skills.length;
    document.querySelector("#jobsAnalyzed").textContent = results.length;
    document.querySelector("#bestMatch").textContent = `${Math.max(0, ...results.map((job) => job.matchScore))}%`;
    const avg = results.length ? Math.round(results.reduce((sum, job) => sum + job.hireChance, 0) / results.length) : 0;
    document.querySelector("#avgHireChance").textContent = `${avg}%`;
  }

  function renderResults(results) {
    elements.resultsList.innerHTML = "";
    const threshold = Number(elements.minimumMatch.value);
    const scoreKey = getSortKey(elements.sortMode.value);
    const sorted = [...results]
      .filter((job) => job.matchScore >= threshold)
      .sort((a, b) => b[scoreKey] - a[scoreKey]);

    if (!sorted.length) {
      elements.resultsList.innerHTML = '<div class="empty-state">No recommendations meet the current minimum match.</div>';
      elements.insights.textContent = results.length
        ? "Try lowering the minimum match or adding more resume details and job descriptions."
        : "Add a resume and job descriptions, then run the analysis.";
      return;
    }

    elements.insights.textContent = `Best recommendation: ${sorted[0].title} at ${sorted[0].company}. Match ${sorted[0].matchScore}%, estimated hire chance ${sorted[0].hireChance}%.`;

    sorted.forEach((job) => {
      const card = elements.template.content.cloneNode(true);
      card.querySelector("h3").textContent = job.title;
      card.querySelector(".company").textContent = `${job.company} - ${job.location}`;
      card.querySelector(".score-ring").style.setProperty("--score", `${job.matchScore}%`);
      card.querySelector(".score-ring span").textContent = `${job.matchScore}%`;
      card.querySelector(".hire-score").textContent = `${job.hireChance}%`;
      card.querySelector(".interest-score").textContent = `${job.interestScore}%`;
      card.querySelector(".skill-score").textContent = `${job.skillFit}%`;
      card.querySelector(".reason-list").innerHTML = job.reasons.map((reason) => `<p>${escapeHtml(reason)}</p>`).join("");
      card.querySelector(".matched-skills").innerHTML = labelTags("Matched", job.matchedSkills, false);
      card.querySelector(".missing-skills").innerHTML = labelTags("Gap", job.missingSkills.slice(0, 8), true);
      card.querySelector(".tailor-action").addEventListener("click", () => tailorHandler(job.id));
      elements.resultsList.appendChild(card);
    });
  }

  function showTailoredResume(tailoredResume, job) {
    currentTailoredResume = tailoredResume;
    elements.tailoredPanel.hidden = false;
    elements.tailoredMeta.textContent = `Created for ${job.title} at ${job.company}. Review before submitting.`;
    elements.tailoredPreview.innerHTML = tailoredResume.previewHtml;
    elements.tailoredPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function downloadTailoredResume(format) {
    if (!currentTailoredResume) return;

    const isDoc = format === "doc";
    const content = isDoc ? currentTailoredResume.html : currentTailoredResume.text;
    const extension = isDoc ? "doc" : "txt";
    const type = isDoc ? "application/msword;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob([content], { type });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = `${currentTailoredResume.fileName}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }

  function getSortKey(sortMode) {
    if (sortMode === "hire") return "hireChance";
    if (sortMode === "interest") return "interestScore";
    return "matchScore";
  }

  function labelTags(label, skills, isMissing) {
    if (!skills.length) return "";
    return skills.map((skill) => `<span class="tag ${isMissing ? "missing" : ""}">${label}: ${escapeHtml(skill)}</span>`).join("");
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char]));
  }

  return {
    bindEvents,
    clearFileInput,
    getInputs,
    renderResults,
    resetPage,
    setSampleJobs,
    setUploadedText,
    showNeedsJobs,
    showNeedsResume,
    showSampleJobsLoaded,
    showTailoredResume,
    showUploadError,
    showUploadReading,
    updateSummary
  };
})();
