export const BSEB_STREAM_STORAGE_KEY = "rankpe_bseb12_stream";

export const BSEB_STREAM_OPTIONS = [
  { id: "All", label: "All Streams" },
  { id: "Science", label: "Science (PCM / PCB)" },
  { id: "Arts", label: "Arts" },
  { id: "Commerce", label: "Commerce" },
];

export const isClass12Board = (preferredExam = "") => {
  const s = String(preferredExam || "").toLowerCase();
  return s.includes("12") && s.includes("board");
};

export const getSavedBsebStream = () => {
  try {
    const val = localStorage.getItem(BSEB_STREAM_STORAGE_KEY);
    if (["All", "Science", "Arts", "Commerce"].includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return "All";
};

export const saveBsebStream = (stream) => {
  try {
    localStorage.setItem(BSEB_STREAM_STORAGE_KEY, stream);
  } catch {
    // ignore storage errors
  }
};

export const detectBsebStreamTag = (subject = "", title = "", description = "") => {
  const subj = String(subject || "").toLowerCase();
  const full = `${subject || ""} ${title || ""} ${description || ""}`.toLowerCase();

  // Explicit stream keywords in Test Series / Mock Test titles
  if (/(^|\W)commerce(\W|$)/.test(full)) return "Commerce";
  if (/(^|\W)science(\W|$)|(^|\W)pcm(\W|$)|(^|\W)pcb(\W|$)|pcmb/.test(full)) {
    return "Science";
  }
  if (/(^|\W)arts(\W|$)|humanities/.test(full)) return "Arts";

  // Economics belongs to both Arts and Commerce in Bihar Board Class 12
  if (subj.includes("economics") || /\beconomics\b|\becon\b|अर्थशास्त्र/.test(full)) {
    return "Arts & Commerce";
  }

  // Commerce subjects
  if (
    /accountancy|accounts|business stud|\bbst\b|entrepreneurship|\beps\b|auditing|लेखाशास्त्र|व्यवसाय अध्ययन|उद्यमिता/.test(
      full
    )
  ) {
    return "Commerce";
  }

  // Science subjects
  if (
    /physics|chemistry|biology|mathematics|\bmaths?\b|भौतिकी|रसायन|जीव विज्ञान|गणित/.test(
      full
    )
  ) {
    return "Science";
  }

  // Arts subjects
  if (
    /history|geography|political|polity|sociology|psychology|home science|philosophy|music|इतिहास|भूगोल|राजनीति|समाजशास्त्र|मनोविज्ञान|गृह विज्ञान|दर्शनशास्त्र/.test(
      full
    )
  ) {
    return "Arts";
  }

  // Common compulsory language subjects (all streams)
  if (/hindi|english|urdu|sanskrit|maithili|हिंदी|अंग्रेजी|उर्दू|संस्कृत/.test(full)) {
    return "Common";
  }

  return "All";
};

export const matchesBsebStream = (selectedStream, subject = "", title = "", description = "") => {
  if (!selectedStream || selectedStream === "All") return true;
  const tag = detectBsebStreamTag(subject, title, description);
  if (tag === "Common" || tag === "All") return true;
  if (tag === "Arts & Commerce") {
    return selectedStream === "Arts" || selectedStream === "Commerce";
  }
  return tag === selectedStream;
};
