window.JobSearchTailor = (() => {
  function tailorResume(resumeText, job) {
    const lines = cleanLines(resumeText);
    const contact = extractContact(lines);
    const sections = extractSections(lines);
    const selectedSkills = prioritizeSkills(job, sections.skills);
    const highlights = buildHighlights(lines, job);
    const projects = buildProjects(sections.projects, job);
    const education = sections.education.length ? sections.education : findEducation(lines);
    const document = {
      name: contact.name || "Candidate Name",
      contact: contact.details,
      targetRole: job.title,
      summary: buildSummary(job, selectedSkills),
      skills: selectedSkills,
      highlights,
      projects,
      education
    };

    return {
      fileName: buildFileName(document.name, job.title),
      html: buildWordDocument(document),
      previewHtml: buildPreviewHtml(document),
      text: buildPlainText(document)
    };
  }

  function cleanLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function extractContact(lines) {
    const name = lines[0] || "";
    const details = [];

    for (let index = 1; index < Math.min(lines.length, 5); index += 1) {
      const line = lines[index];
      if (/technical skills|projects|education/i.test(line)) break;
      details.push(line);
    }

    return { name, details };
  }

  function extractSections(lines) {
    const sections = { skills: [], projects: [], education: [] };
    let currentSection = "";

    lines.forEach((line) => {
      if (/^technical skills$/i.test(line)) {
        currentSection = "skills";
        return;
      }
      if (/^projects$/i.test(line)) {
        currentSection = "projects";
        return;
      }
      if (/^education$/i.test(line)) {
        currentSection = "education";
        return;
      }
      if (sections[currentSection]) sections[currentSection].push(line);
    });

    return sections;
  }

  function prioritizeSkills(job, resumeSkillLines) {
    const resumeSkills = resumeSkillLines
      .join(", ")
      .split(/[,|]/)
      .map((skill) => skill.replace(/^[^:]+:\s*/, "").trim())
      .filter(Boolean);
    const jobSkills = [...job.matchedSkills, ...job.missingSkills.slice(0, 5)];
    const merged = [...jobSkills, ...resumeSkills]
      .map(toTitleCase)
      .filter((skill) => skill.length > 1);

    return [...new Set(merged)].slice(0, 20);
  }

  function buildSummary(job, skills) {
    const focus = skills.slice(0, 6).join(", ") || "relevant software development skills";
    return `Software developer with project experience aligned to ${job.title}, emphasizing ${focus}. Skilled at building practical applications, processing data/documents, designing APIs, and creating user-facing tools matched to business requirements.`;
  }

  function buildHighlights(lines, job) {
    const keywords = [...job.matchedSkills, ...job.jobSkills].map((skill) => skill.toLowerCase());
    const resumeMatches = lines
      .filter((line) => line.length > 35)
      .filter((line) => keywords.some((keyword) => line.toLowerCase().includes(keyword)))
      .map(normalizeBullet)
      .filter((line) => !isSectionHeading(line))
      .slice(0, 4);

    const tailored = [];
    if (job.matchedSkills.length) tailored.push(`Strong match for ${job.matchedSkills.slice(0, 6).join(", ")} based on resume and job description overlap.`);
    tailored.push(`Relevant project experience can support ${job.title} responsibilities at ${job.company}.`);
    if (job.missingSkills.length) tailored.push(`For best accuracy, add truthful experience or learning evidence for ${job.missingSkills.slice(0, 4).join(", ")} if applicable.`);

    return [...resumeMatches, ...tailored].slice(0, 5);
  }

  function buildProjects(projectLines, job) {
    const chunks = splitProjectChunks(projectLines);
    const scored = chunks
      .map((chunk) => ({ chunk, score: scoreChunk(chunk, job) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ chunk }) => formatProject(chunk, job));

    if (scored.length) return scored;

    return [{
      title: `${job.title} Relevant Project Experience`,
      bullets: [
        `Built software projects demonstrating ${job.matchedSkills.slice(0, 5).join(", ") || "technical problem solving and application development"}.`,
        "Designed, implemented, tested, and iterated functional features using resume-backed technical skills."
      ]
    }];
  }

  function splitProjectChunks(projectLines) {
    const chunks = [];
    let current = [];

    projectLines.forEach((line) => {
      const startsProject = / - |system|platform|api|agent|analyser|analyzer|management/i.test(line) && line.length < 110;
      if (startsProject && current.length) {
        chunks.push(current);
        current = [];
      }
      current.push(line);
    });

    if (current.length) chunks.push(current);
    return chunks.filter((chunk) => chunk.some((line) => line.length > 20));
  }

  function scoreChunk(chunk, job) {
    const text = chunk.join(" ").toLowerCase();
    return [...job.matchedSkills, ...job.jobSkills].reduce((score, skill) => {
      return text.includes(skill.toLowerCase()) ? score + 1 : score;
    }, 0);
  }

  function formatProject(chunk, job) {
    const title = chunk[0].replace(/^[-*]\s*/, "");
    const keywords = [...job.matchedSkills, ...job.jobSkills].map((skill) => skill.toLowerCase());
    const bullets = chunk
      .slice(1)
      .filter((line) => line.length > 30)
      .filter((line) => keywords.some((keyword) => line.toLowerCase().includes(keyword)))
      .map(normalizeBullet)
      .slice(0, 3);

    if (!bullets.length) {
      bullets.push(`Applied relevant skills for ${job.title}, including ${job.matchedSkills.slice(0, 5).join(", ") || "application development and problem solving"}.`);
    }

    return { title, bullets };
  }

  function findEducation(lines) {
    return lines.filter((line) => /college|university|bsc|b\.sc|degree|cgpa|graduated/i.test(line)).slice(0, 4);
  }

  function buildPlainText(document) {
    return [
      document.name,
      document.contact.join(" | "),
      "",
      `TARGET ROLE: ${document.targetRole}`,
      "",
      "PROFESSIONAL SUMMARY",
      document.summary,
      "",
      "CORE SKILLS",
      document.skills.join(", "),
      "",
      "RELEVANT HIGHLIGHTS",
      ...document.highlights.map((item) => `- ${item}`),
      "",
      "PROJECT EXPERIENCE",
      ...document.projects.flatMap((project) => [project.title, ...project.bullets.map((item) => `- ${item}`)]),
      "",
      "EDUCATION",
      ...document.education
    ].join("\n");
  }

  function buildPreviewHtml(document) {
    return `
      <h1 class="resume-name">${escapeHtml(document.name)}</h1>
      <p class="resume-contact">${escapeHtml(document.contact.join(" | "))}</p>
      ${section("Target Role", `<p>${escapeHtml(document.targetRole)}</p>`)}
      ${section("Professional Summary", `<p>${escapeHtml(document.summary)}</p>`)}
      ${section("Core Skills", `<p>${escapeHtml(document.skills.join(", "))}</p>`)}
      ${section("Relevant Highlights", list(document.highlights))}
      ${section("Project Experience", document.projects.map(projectPreview).join(""))}
      ${section("Education", document.education.map((item) => `<p>${escapeHtml(item)}</p>`).join(""))}
    `;
  }

  function buildWordDocument(document) {
    const body = buildPreviewHtml(document)
      .replaceAll('class="resume-name"', 'class="resume-name"')
      .replaceAll('class="resume-contact"', 'class="resume-contact"');

    return `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8">
  <meta name="ProgId" content="Word.Document">
  <meta name="Generator" content="Job Search Agent">
  <title>${escapeHtml(document.name)} Resume</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
  <style>
    @page Section1 { size: 8.5in 11in; margin: 0.55in 0.6in 0.55in 0.6in; }
    div.Section1 { page: Section1; }
    body { font-family: Arial, sans-serif; color: #111827; font-size: 10.5pt; line-height: 1.25; }
    .resume-name { margin: 0; text-align: center; font-size: 20pt; color: #0f172a; }
    .resume-contact { margin: 3pt 0 9pt; text-align: center; color: #374151; font-size: 9pt; }
    .resume-section-title { margin: 10pt 0 4pt; border-bottom: 1pt solid #cbd5e1; color: #0f172a; font-size: 10pt; font-weight: bold; text-transform: uppercase; }
    .resume-project-title { margin: 5pt 0 2pt; font-weight: bold; }
    p { margin: 0 0 4pt; }
    ul { margin: 0 0 5pt 18pt; padding: 0; }
    li { margin: 0 0 2pt; }
  </style>
</head>
<body><div class="Section1">${body}</div></body>
</html>`;
  }

  function section(title, content) {
    return `<h2 class="resume-section-title">${escapeHtml(title)}</h2>${content}`;
  }

  function list(items) {
    return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
  }

  function projectPreview(project) {
    return `<p class="resume-project-title">${escapeHtml(project.title)}</p>${list(project.bullets)}`;
  }

  function normalizeBullet(line) {
    return line.replace(/^[*-]\s*/, "").replace(/\s+/g, " ").trim();
  }

  function isSectionHeading(line) {
    return /^(technical skills|projects|education|key capabilities|tech stack)$/i.test(line);
  }

  function buildFileName(name, role) {
    const base = `${name || "tailored"}_${role || "resume"}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return base || "tailored_resume";
  }

  function toTitleCase(value) {
    return value.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));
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

  return { tailorResume };
})();
