window.JobSearchAnalysis = (() => {
  const { skillCatalog } = window.JobSearchData;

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

  function buildProfile(text, targetRole, locationPreference) {
    const lower = normalize(text);
    const skills = extractSkills(lower);
    const years = extractYears(lower);
    const roleWords = extractRoleWords(targetRole || text);
    const preferredLocation = normalize(locationPreference);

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

  function normalize(text) {
    return String(text || "").toLowerCase().replace(/\s+/g, " ");
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  return {
    buildProfile,
    parseJobs,
    scoreJob
  };
})();
