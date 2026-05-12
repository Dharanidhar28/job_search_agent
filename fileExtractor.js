window.JobSearchFiles = (() => {
  function configurePdfWorker() {
    if (!window.pdfjsLib) return;
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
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

  return {
    configurePdfWorker,
    extractFileText,
    isSupportedUpload
  };
})();
