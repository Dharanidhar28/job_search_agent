const skillCatalog = [
  "python", "javascript", "typescript", "react", "node", "express", "django", "flask",
  "fastapi", "sql", "postgresql", "mysql", "mongodb", "redis", "aws", "azure", "gcp",
  "docker", "kubernetes", "git", "html", "css", "tailwind", "java", "spring", "c++",
  "c#", ".net", "php", "laravel", "ruby", "rails", "go", "rust", "swift", "kotlin",
  "android", "ios", "machine learning", "deep learning", "nlp", "pandas", "numpy",
  "scikit-learn", "tensorflow", "pytorch", "tableau", "power bi", "excel", "figma",
  "ui", "ux", "seo", "analytics", "salesforce", "crm", "rest", "graphql", "linux",
  "ci/cd", "terraform", "spark", "hadoop", "airflow", "etl", "data analysis",
  "data visualization", "project management", "agile", "scrum", "testing", "jest",
  "playwright", "selenium", "communication", "leadership", "customer support"
];

const sampleJobs = `Frontend React Developer - BrightStack
Location: Remote
We need a frontend developer with React, JavaScript, TypeScript, CSS, HTML, Git, REST APIs, testing, and strong communication. Experience with Figma and accessibility is a plus.
---
Python Data Analyst - InsightWorks
Location: Bengaluru
Looking for a data analyst skilled in Python, SQL, Excel, Pandas, NumPy, Tableau or Power BI, data visualization, analytics, and stakeholder communication.
---
Backend Engineer - CloudForge
Location: Pune
Hiring a backend engineer with Node, Express, PostgreSQL, Redis, Docker, AWS, REST, CI/CD, testing, and scalable API design experience.
---
Machine Learning Engineer - ModelCraft
Location: Remote
Seeking machine learning engineer with Python, machine learning, deep learning, NLP, scikit-learn, TensorFlow or PyTorch, data pipelines, SQL, and cloud deployment experience.`;

const resumeInput = document.querySelector("#resumeInput");
const jobsInput = document.querySelector("#jobsInput");
const analyzeBtn = document.querySelector("#analyzeBtn");
const loadSampleBtn = document.querySelector("#loadSampleBtn");
const sortMode = document.querySelector("#sortMode");
const resultsList = document.querySelector("#resultsList");
const insights = document.querySelector("#insights");
const targetRole = document.querySelector("#targetRole");
const locationPref = document.querySelector("#locationPref");
const minimumMatch = document.querySelector("#minimumMatch");
const minimumMatchValue = document.querySelector("#minimumMatchValue");
const resumeFile = document.querySelector("#resumeFile");
const jobsFile = document.querySelector("#jobsFile");
const resumeStatus = document.querySelector("#resumeStatus");
const jobsStatus = document.querySelector("#jobsStatus");
const template = document.querySelector("#jobCardTemplate");

let latestResults = [];
configurePdfWorker();
jobsInput.value = sampleJobs;
runAnalysis();

minimumMatch.addEventListener("input", () => {
  minimumMatchValue.textContent = `${minimumMatch.value}%`;
  renderResults();
});

loadSampleBtn.addEventListener("click", () => {
  jobsInput.value = sampleJobs;
  runAnalysis();
});

analyzeBtn.addEventListener("click", runAnalysis);
sortMode.addEventListener("change", renderResults);
resumeFile.addEventListener("change", (event) => readTextFile(event, resumeInput, resumeStatus, "resume"));
jobsFile.addEventListener("change", (event) => readTextFile(event, jobsInput, jobsStatus, "jobs"));

async function readTextFile(event, target, statusElement, fileKind) {
  const [file] = event.target.files;
  if (!file) return;

  statusElement.classList.remove("error");
  statusElement.textContent = `Reading ${file.name}...`;

  if (!isSupportedUpload(file)) {
    statusElement.classList.add("error");
    statusElement.textContent = "This app supports TXT, MD, CSV, JSON, PDF, and DOCX files. For older DOC files, open the document and paste the text.";
    event.target.value = "";
    return;
  }

  try {
    const content = (await extractFileText(file)).trim();
    target.value = content;
    statusElement.textContent = content
      ? `${fileKind === "resume" ? "Resume" : "Jobs"} loaded from ${file.name}.`
      : `${file.name} was empty.`;

    if (fileKind === "resume" && !jobsInput.value.trim()) {
      jobsInput.value = sampleJobs;
      jobsStatus.textContent = "Sample jobs loaded so recommendations can run immediately.";
    }

    runAnalysis();
  } catch (error) {
    statusElement.classList.add("error");
    statusElement.textContent = error.message || `Could not read ${file.name}. Try pasting the text instead.`;
  }
}

function isSupportedUpload(file) {
  return isReadableTextFile(file) || isPdfFile(file) || isDocxFile(file);
}

function isReadableTextFile(file) {
  const readableExtensions = /\.(txt|md|csv|json)$/i;
  const readableTypes = new Set(["text/plain", "text/markdown", "text/csv", "application/json"]);
  return readableExtensions.test(file.name) || readableTypes.has(file.type);
}

function isPdfFile(file) {
  return /\.pdf$/i.test(file.name) || file.type === "application/pdf";
}

function isDocxFile(file) {
  return /\.docx$/i.test(file.name) || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
}

async function extractFileText(file) {
  if (isReadableTextFile(file)) return file.text();
  if (isPdfFile(file)) return extractPdfText(file);
  if (isDocxFile(file)) return extractDocxText(file);
  throw new Error("Unsupported file type.");
}

async function extractPdfText(file) {
  if (!window.pdfjsLib) {
    throw new Error("PDF support could not load. Check your internet connection, then refresh the page.");
  }

  const buffer = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str).join(" "));
  }

  return pages.join("\n\n");
}

async function extractDocxText(file) {
  if (!window.mammoth) {
    throw new Error("DOCX support could not load. Check your internet connection, then refresh the page.");
  }

  const buffer = await file.arrayBuffer();
  const result = await window.mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value || "";
}

function configurePdfWorker() {
  if (!window.pdfjsLib) return;
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

function runAnalysis() {
  const resume = resumeInput.value.trim();
  const jobs = parseJobs(jobsInput.value);
  const resumeProfile = buildProfile(resume);

  if (!resume) {
    latestResults = [];
    updateSummary(resumeProfile, latestResults);
    resultsList.innerHTML = "";
    insights.textContent = "Upload or paste a resume to start the analysis.";
    return;
  }

  if (!jobs.length) {
    latestResults = [];
    updateSummary(resumeProfile, latestResults);
    resultsList.innerHTML = "";
    insights.textContent = "Add job descriptions or click Samples to create recommendations.";
    return;
  }

  latestResults = jobs.map((job) => scoreJob(job, resumeProfile));
  updateSummary(resumeProfile, latestResults);
  renderResults();
}

function parseJobs(rawText) {
  return rawText
    .split(/\n\s*---+\s*\n/g)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((description, index) => {
      const lines = description.split("\n").map((line) => line.trim()).filter(Boolean);
      const titleLine = lines[0] || `Job ${index + 1}`;
      const [title, company] = titleLine.split(/\s+-\s+/);
      const locationLine = lines.find((line) => /^location:/i.test(line));

      return {
        id: index,
        title: title || `Job ${index + 1}`,
        company: company || "Company not specified",
        location: locationLine ? locationLine.replace(/^location:\s*/i, "") : "Location not specified",
        description
      };
    });
}

function buildProfile(text) {
  const lower = normalize(text);
  const skills = extractSkills(lower);
  const years = extractYears(lower);
  const roleWords = extractRoleWords(targetRole.value || text);
  const preferredLocation = normalize(locationPref.value);

  return { text, lower, skills, years, roleWords, preferredLocation };
}

function scoreJob(job, profile) {
  const normalizedJob = normalize(job.description);
  const jobSkills = extractSkills(normalizedJob);
  const matchedSkills = jobSkills.filter((skill) => profile.skills.includes(skill));
  const missingSkills = jobSkills.filter((skill) => !profile.skills.includes(skill));
  const skillFit = jobSkills.length ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 40;
  const roleFit = calculateRoleFit(normalizedJob, profile.roleWords);
  const locationFit = calculateLocationFit(normalizedJob, profile.preferredLocation);
  const experienceFit = calculateExperienceFit(normalizedJob, profile.years);
  const interestScore = clamp(Math.round(roleFit * 0.55 + skillFit * 0.3 + locationFit * 0.15), 0, 100);
  const matchScore = clamp(Math.round(skillFit * 0.55 + roleFit * 0.2 + experienceFit * 0.15 + locationFit * 0.1), 0, 100);
  const hireChance = clamp(Math.round(matchScore * 0.68 + experienceFit * 0.18 + Math.min(matchedSkills.length * 2, 14)), 5, 95);

  return {
    ...job,
    jobSkills,
    matchedSkills,
    missingSkills,
    skillFit,
    roleFit,
    locationFit,
    experienceFit,
    interestScore,
    matchScore,
    hireChance,
    reasons: buildReasons(job, matchedSkills, missingSkills, skillFit, locationFit, experienceFit)
  };
}

function extractSkills(text) {
  return skillCatalog.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, "i").test(text);
  });
}

function extractYears(text) {
  const matches = [...text.matchAll(/(\d+)\+?\s*(?:years|yrs|year)/gi)].map((match) => Number(match[1]));
  return matches.length ? Math.max(...matches) : 0;
}

function extractRoleWords(text) {
  const stopWords = new Set(["and", "with", "the", "for", "job", "role", "resume", "experience", "work", "project"]);
  return normalize(text)
    .split(/[^a-z0-9+#.]+/)
    .filter((word) => word.length > 2 && !stopWords.has(word))
    .slice(0, 24);
}

function calculateRoleFit(jobText, roleWords) {
  if (!roleWords.length) return 55;
  const hits = roleWords.filter((word) => jobText.includes(word)).length;
  return clamp(Math.round((hits / roleWords.length) * 100), 20, 100);
}

function calculateLocationFit(jobText, preference) {
  if (!preference) return 70;
  if (jobText.includes(preference)) return 100;
  if (preference.includes("remote") && jobText.includes("remote")) return 100;
  return jobText.includes("remote") ? 72 : 35;
}

function calculateExperienceFit(jobText, candidateYears) {
  const requiredYears = extractYears(jobText);
  if (!requiredYears) return candidateYears ? 78 : 60;
  if (candidateYears >= requiredYears) return 100;
  if (candidateYears === 0) return 38;
  return clamp(Math.round((candidateYears / requiredYears) * 100), 35, 92);
}

function buildReasons(job, matched, missing, skillFit, locationFit, experienceFit) {
  const reasons = [];
  if (matched.length) reasons.push(`Strong overlap in ${matched.slice(0, 5).join(", ")}.`);
  if (missing.length) reasons.push(`Improve chances by adding ${missing.slice(0, 4).join(", ")}.`);
  if (skillFit >= 75) reasons.push("The job requirements are close to the resume skills.");
  if (locationFit >= 90) reasons.push(`Location preference matches ${job.location}.`);
  if (experienceFit < 60) reasons.push("Experience level may be below the job description.");
  return reasons.length ? reasons : ["This role has limited clear skill data, so the estimate is conservative."];
}

function renderResults() {
  resultsList.innerHTML = "";
  const threshold = Number(minimumMatch.value);
  const sorted = [...latestResults]
    .filter((job) => job.matchScore >= threshold)
    .sort((a, b) => b[sortMode.value === "hire" ? "hireChance" : sortMode.value === "interest" ? "interestScore" : "matchScore"] - a[sortMode.value === "hire" ? "hireChance" : sortMode.value === "interest" ? "interestScore" : "matchScore"]);

  if (!sorted.length) {
    resultsList.innerHTML = '<div class="empty-state">No recommendations meet the current minimum match.</div>';
    insights.textContent = latestResults.length
      ? "Try lowering the minimum match or adding more resume details and job descriptions."
      : "Add a resume and job descriptions, then run the analysis.";
    return;
  }

  insights.textContent = `Best recommendation: ${sorted[0].title} at ${sorted[0].company}. Match ${sorted[0].matchScore}%, estimated hire chance ${sorted[0].hireChance}%.`;

  sorted.forEach((job) => {
    const card = template.content.cloneNode(true);
    card.querySelector("h3").textContent = job.title;
    card.querySelector(".company").textContent = `${job.company} · ${job.location}`;
    card.querySelector(".score-ring").style.setProperty("--score", `${job.matchScore}%`);
    card.querySelector(".score-ring span").textContent = `${job.matchScore}%`;
    card.querySelector(".hire-score").textContent = `${job.hireChance}%`;
    card.querySelector(".interest-score").textContent = `${job.interestScore}%`;
    card.querySelector(".skill-score").textContent = `${job.skillFit}%`;
    card.querySelector(".reason-list").innerHTML = job.reasons.map((reason) => `<p>${escapeHtml(reason)}</p>`).join("");
    card.querySelector(".matched-skills").innerHTML = labelTags("Matched", job.matchedSkills, false);
    card.querySelector(".missing-skills").innerHTML = labelTags("Gap", job.missingSkills.slice(0, 8), true);
    resultsList.appendChild(card);
  });
}

function labelTags(label, skills, isMissing) {
  if (!skills.length) return "";
  return skills.map((skill) => `<span class="tag ${isMissing ? "missing" : ""}">${label}: ${escapeHtml(skill)}</span>`).join("");
}

function updateSummary(profile, results) {
  document.querySelector("#resumeSkillCount").textContent = profile.skills.length;
  document.querySelector("#jobsAnalyzed").textContent = results.length;
  document.querySelector("#bestMatch").textContent = `${Math.max(0, ...results.map((job) => job.matchScore))}%`;
  const avg = results.length ? Math.round(results.reduce((sum, job) => sum + job.hireChance, 0) / results.length) : 0;
  document.querySelector("#avgHireChance").textContent = `${avg}%`;
}

function normalize(text) {
  return String(text || "").toLowerCase().replace(/\s+/g, " ");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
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
