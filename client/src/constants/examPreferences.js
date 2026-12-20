export const EXAM_PREFERENCE_GROUPS = [
  {
    label: "Board / School Exams",
    options: [
      "Class 10th (Board Exam)",
      "Class 12th (Board Exam)",
    ],
  },
  {
    label: "SSC Exams",
    options: [
      "SSC - CGL",
      "SSC - CHSL",
      "SSC - MTS",
      "SSC - GD",
      "SSC - CPO",
      "SSC - Steno",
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
    ],
  },
  {
    label: "Bihar Police, Daroga & BPSC",
    options: [
      "Bihar Police (Constable)",
      "Bihar Daroga (BPSSC SI)",
      "BPSC (CCE / TRE)",
      "Bihar SSC (BSSC Inter / CGL)",
    ],
  },
  {
    label: "Defence, Police & Banking",
    options: [
      "Defence (Army / Agniveer / NDA / CDS)",
      "State Police Exam",
      "Banking (IBPS / SBI / RBI)",
    ],
  },
  {
    label: "Teaching & Entrance Exams",
    options: [
      "Teaching (CTET / Bihar STET / TET)",
      "JEE",
      "NEET",
      "CUET",
    ],
  },
];

export const EXAM_PREFERENCES = EXAM_PREFERENCE_GROUPS.flatMap(
  (group) => group.options
);
