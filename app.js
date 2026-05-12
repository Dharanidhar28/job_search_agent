const { sampleJobs } = window.JobSearchData;
const { configurePdfWorker, extractFileText, isSupportedUpload } = window.JobSearchFiles;
const { buildProfile, parseJobs, scoreJob } = window.JobSearchAnalysis;
const { tailorResume } = window.JobSearchTailor;
const ui = window.JobSearchUI;

let latestResults = [];

configurePdfWorker();
ui.resetPage();
ui.bindEvents({
  onAnalyze: runAnalysis,
  onLoadSamples: loadSampleJobs,
  onFileUpload: handleFileUpload,
  onRender: renderResults,
  onTailor: handleTailorResume
});
runAnalysis();

function loadSampleJobs() {
  ui.setSampleJobs(sampleJobs);
  runAnalysis();
}

async function handleFileUpload(event, fileKind) {
  const [file] = event.target.files;
  if (!file) return;

  ui.showUploadReading(fileKind, file.name);

  if (!isSupportedUpload(file)) {
    ui.showUploadError(
      fileKind,
      "This app supports TXT, MD, CSV, JSON, PDF, and DOCX files. For older DOC files, open the document and paste the text."
    );
    ui.clearFileInput(fileKind);
    return;
  }

  try {
    const content = (await extractFileText(file)).trim();
    ui.setUploadedText(fileKind, content, file.name);

    const { jobs } = ui.getInputs();
    if (fileKind === "resume" && !jobs.trim()) {
      ui.setSampleJobs(sampleJobs);
      ui.showSampleJobsLoaded();
    }

    runAnalysis();
  } catch (error) {
    ui.showUploadError(fileKind, error.message || `Could not read ${file.name}. Try pasting the text instead.`);
  }
}

function runAnalysis() {
  const inputs = ui.getInputs();
  const jobs = parseJobs(inputs.jobs);
  const resumeProfile = buildProfile(inputs.resume, inputs.targetRole, inputs.locationPref);

  if (!inputs.resume) {
    latestResults = [];
    ui.updateSummary(resumeProfile, latestResults);
    ui.showNeedsResume();
    return;
  }

  if (!jobs.length) {
    latestResults = [];
    ui.updateSummary(resumeProfile, latestResults);
    ui.showNeedsJobs();
    return;
  }

  latestResults = jobs.map((job) => scoreJob(job, resumeProfile));
  ui.updateSummary(resumeProfile, latestResults);
  renderResults();
}

function renderResults() {
  ui.renderResults(latestResults);
}

function handleTailorResume(jobId) {
  const inputs = ui.getInputs();
  const job = latestResults.find((result) => result.id === jobId);

  if (!job || !inputs.resume) return;

  const tailoredResume = tailorResume(inputs.resume, job);
  ui.showTailoredResume(tailoredResume, job);
}
