export const EXAM_PREFERENCE_GROUPS = [
  {
    label: "SSC Exams",
    options: [
      "SSC - CGL",
      "SSC - CHSL",
      "SSC - MTS",
      "SSC - GD",
      "SSC - CPO",
      "SSC - Steno",
      "SSC - Selection Post",
      "SSC - JE",
    ],
  },
  {
    label: "Railway Exams",
    options: [
      "Railway - NTPC",
      "Railway - Group D",
      "Railway - ALP & Technician",
      "Railway - RPF (Constable / SI)",
      "Railway - JE",
      "Railway - Station Master",
    ],
  },
  {
    label: "Bihar Exams (BPSC, Police, Daroga, BSSC & More)",
    options: [
      "BPSC (CCE / TRE)",
      "Bihar Daroga (BPSSC SI)",
      "Bihar Police (Constable)",
      "Bihar SSC (BSSC Inter / CGL)",
      "Bihar Civil Court",
      "Bihar Beltron / DEO",
      "Bihar Excise Constable / Forester",
      "Bihar D.El.Ed / B.Ed",
      "Teaching (CTET / Bihar STET / TET)",
    ],
  },
  {
    label: "Board / School Exams",
    options: [
      "Class 10th (Board Exam)",
      "Class 12th (Board Exam)",
    ],
  },
  {
    label: "UPSC, Defence & Banking",
    options: [
      "UPSC (CSE / CDS / CAPF)",
      "Defence (Army / Agniveer / NDA / CDS)",
      "State Police Exam",
      "Banking (IBPS / SBI / RBI)",
    ],
  },
  {
    label: "Entrance Exams",
    options: [
      "JEE",
      "NEET",
      "CUET",
    ],
  },
];

export const EXAM_PREFERENCES = EXAM_PREFERENCE_GROUPS.flatMap(
  (group) => group.options
);
