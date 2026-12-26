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
  const full = `${subject || ""} ${title || ""} ${description || ""}`.toLowerCase();

  // 1. Check Arts subjects FIRST so "Political Science" and "Home Science"
  //    are NEVER misclassified as Science!
  if (
    /political\s*science|polity|home\s*science|history|geography|sociology|psychology|philosophy|music|इतिहास|भूगोल|राजनीति|समाजशास्त्र|मनोविज्ञान|गृह विज्ञान|दर्शनशास्त्र|संगीत/.test(
      full
    )
  ) {
    return "Arts";
  }

  // 2. Economics belongs to BOTH Arts and Commerce in Bihar Board Class 12
  if (/\beconomics\b|\becon\b|अर्थशास्त्र/.test(full)) {
    return "Arts & Commerce";
  }

  // 3. Commerce subjects
  if (
    /accountancy|accounts|business\s*stud|\bbst\b|entrepreneurship|\beps\b|auditing|लेखाशास्त्र|व्यवसाय अध्ययन|उद्यमिता/.test(
      full
    )
  ) {
    return "Commerce";
  }

  // 4. Science subjects
  if (
    /physics|chemistry|biology|mathematics|\bmaths?\b|भौतिकी|रसायन|जीव विज्ञान|गणित/.test(
      full
    )
  ) {
    return "Science";
  }

  // 5. Explicit stream labels (for Test Series bundle titles like "12th Science Pro Test Series")
  //    Strip "political science" / "home science" safety check already handled in step 1.
  if (/(^|\W)commerce(\W|$)/.test(full)) return "Commerce";
  if (/(^|\W)arts(\W|$)|humanities/.test(full)) return "Arts";
  if (/(^|\W)pcmb?(\W|$)|(^|\W)pcb(\W|$)|(^|\W)science(\W|$)/.test(full)) {
    return "Science";
  }

  // 6. Common compulsory language subjects (shown in Science, Arts & Commerce)
  if (/hindi|english|urdu|sanskrit|maithili|हिंदी|अंग्रेजी|उर्दू|संस्कृत|मैथिली/.test(full)) {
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
