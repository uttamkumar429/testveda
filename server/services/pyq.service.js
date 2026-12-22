const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");
const PYQ = require("../models/PYQ");
const Profile = require("../models/Profile");
const ApiError = require("../utils/ApiError");
const { notifyStudentsByExams } = require("./notification.service");

const FOLDER = "AbhyasVeda/pyq";
const URL_TTL = 10 * 60;

// ===============================
// QUESTIONS NORMALIZER
// ===============================

const normalizeQuestions = (value) => {
  if (value === undefined || value === null || value === "") {
    return [];
  }

  let questions = value;

  if (typeof questions === "string") {
    try {
      questions = JSON.parse(questions);
    } catch {
      throw new ApiError(
        400,
        "Questions must be valid JSON."
      );
    }
  }

  if (!Array.isArray(questions)) {
    throw new ApiError(
      400,
      "Questions must be an array."
    );
  }

  return questions.map((q, index) => {
    const required = [
      "question",
      "optionA",
      "optionB",
      "optionC",
      "optionD",
      "correctAnswer",
    ];

    for (const field of required) {
      if (
        typeof q?.[field] !== "string" ||
        q[field].trim() === ""
      ) {
        throw new ApiError(
          400,
          `Question ${index + 1}: ${field} is required.`
        );
      }
    }

    if (
      !["A", "B", "C", "D"].includes(q.correctAnswer)
    ) {
      throw new ApiError(
        400,
        `Question ${index + 1}: correctAnswer must be A, B, C or D.`
      );
    }

    const marks = Number(q.marks ?? 1);
    const negativeMarks = Number(
      q.negativeMarks ?? 0
    );

    if (!Number.isFinite(marks) || marks < 1) {
      throw new ApiError(
        400,
        `Question ${index + 1}: marks must be at least 1.`
      );
    }

    if (
      !Number.isFinite(negativeMarks) ||
      negativeMarks < 0
    ) {
      throw new ApiError(
        400,
        `Question ${index + 1}: negativeMarks cannot be negative.`
      );
    }

    return {
      question: String(q.question || "").trim(),
      optionA: String(q.optionA || "").trim(),
      optionB: String(q.optionB || "").trim(),
      optionC: String(q.optionC || "").trim(),
      optionD: String(q.optionD || "").trim(),
      correctAnswer: String(q.correctAnswer || "A").trim().toUpperCase(),
      questionHindi: String(q.questionHindi || "").trim(),
      optionAHindi: String(q.optionAHindi || "").trim(),
      optionBHindi: String(q.optionBHindi || "").trim(),
      optionCHindi: String(q.optionCHindi || "").trim(),
      optionDHindi: String(q.optionDHindi || "").trim(),
      marks,
      negativeMarks,
      explanation: String(q.explanation || "").trim(),
      explanationHindi: String(q.explanationHindi || "").trim(),
    };
  });
};

// ===============================
// CLOUDINARY PDF UPLOAD
// ===============================

const uploadPdf = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: FOLDER,
        resource_type: "raw",
        type: "authenticated",
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    stream.end(file.buffer);
  });

// ===============================
// CLOUDINARY PDF DELETE
// ===============================

const deletePdf = async (publicId) => {
  if (!publicId) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "raw",
      type: "authenticated",
    });
  } catch (error) {
    console.error(
      "PYQ PDF delete failed:",
      error?.message || error
    );
  }
};

// ===============================
// SIGNED PDF URL
// ===============================

const signedPdfUrl = (
  publicId,
  attachment = false
) => {
  if (!publicId) {
    return null;
  }

  return cloudinary.utils.private_download_url(
    publicId,
    "pdf",
    {
      resource_type: "raw",
      type: "authenticated",
      secure: true,
      attachment,
      expires_at:
        Math.floor(Date.now() / 1000) + URL_TTL,
    }
  );
};

// ===============================
// CREATE PYQ
// ===============================

const createPYQ = async ({
  body,
  file,
  createdBy,
}) => {
  const examName = String(
    body.examName || ""
  ).trim();

  const paperName = String(
    body.paperName || ""
  ).trim();

  const subject = String(
    body.subject || ""
  ).trim();

  const year = Number(body.year);

  if (
    !examName ||
    !paperName ||
    !subject ||
    !Number.isInteger(year)
  ) {
    throw new ApiError(
      400,
      "Exam, year, paper name and subject are required."
    );
  }

  if (!file?.buffer) {
    throw new ApiError(
      400,
      "Please select the PYQ PDF file."
    );
  }

  if (
    file.buffer.subarray(0, 5).toString("ascii") !==
    "%PDF-"
  ) {
    throw new ApiError(
      400,
      "The selected file is not a valid PDF."
    );
  }

  const questions = normalizeQuestions(
    body.questions
  );

  let uploaded = null;

  try {
    uploaded = await uploadPdf(file);

    const pyq = await PYQ.create({
      examName,
      year,
      paperName,
      subject,
      description: String(
        body.description || ""
      ).trim(),
      questions,
      pdfPublicId: uploaded.public_id,
      pdfOriginalName: file.originalname,
      createdBy,
    });

    notifyStudentsByExams({
      examCategories: [examName],
      type: "PYQ",
      priority: "NORMAL",
      title: `New PYQ Paper: ${examName} (${year})`,
      message: `${paperName} â€” ${subject} PDF paper${questions.length ? ` with ${questions.length} practice questions` : ""} is now live.`,
      relatedId: pyq._id,
      relatedModel: "PYQ",
      actionUrl: "/student/pyq",
    }).catch((err) =>
      console.error("PYQ auto-notification failed:", err?.message || err)
    );

    const createdObj = pyq.toObject();
    return {
      ...createdObj,
      pdfViewUrl: signedPdfUrl(createdObj.pdfPublicId, false),
      pdfDownloadUrl: signedPdfUrl(createdObj.pdfPublicId, true),
    };
  } catch (error) {
    if (uploaded?.public_id) {
      await deletePdf(uploaded.public_id);
    }

    if (error instanceof ApiError) {
      throw error;
    }

    console.error(
      "Create PYQ failed:",
      error?.message || error
    );

    throw new ApiError(
      500,
      "Unable to create PYQ."
    );
  }
};

// ===============================
// UPDATE PYQ
// ===============================

const updatePYQ = async ({
  id,
  body,
  file,
}) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(
      400,
      "Invalid PYQ ID."
    );
  }

  const pyq = await PYQ.findById(id);

  if (!pyq) {
    throw new ApiError(
      404,
      "PYQ not found."
    );
  }

  const examName = String(
    body.examName || ""
  ).trim();

  const paperName = String(
    body.paperName || ""
  ).trim();

  const subject = String(
    body.subject || ""
  ).trim();

  const year = Number(body.year);

  if (
    !examName ||
    !paperName ||
    !subject ||
    !Number.isInteger(year)
  ) {
    throw new ApiError(
      400,
      "Exam, year, paper name and subject are required."
    );
  }

  const questions = normalizeQuestions(
    body.questions
  );

  let uploaded = null;

  try {
    // New PDF is optional during update.
    if (file?.buffer) {
      if (
        file.buffer.subarray(0, 5).toString("ascii") !==
        "%PDF-"
      ) {
        throw new ApiError(
          400,
          "The selected file is not a valid PDF."
        );
      }

      uploaded = await uploadPdf(file);
    }

    const oldPdfPublicId = pyq.pdfPublicId;

    pyq.examName = examName;
    pyq.year = year;
    pyq.paperName = paperName;
    pyq.subject = subject;

    pyq.description = String(
      body.description || ""
    ).trim();

    pyq.questions = questions;

    // Replace PDF only when a new PDF was selected.
    if (uploaded) {
      pyq.pdfPublicId =
        uploaded.public_id;

      pyq.pdfOriginalName =
        file.originalname;
    }

    await pyq.save();

    // Delete old PDF only after successful DB update.
    if (
      uploaded &&
      oldPdfPublicId &&
      oldPdfPublicId !== uploaded.public_id
    ) {
      await deletePdf(oldPdfPublicId);
    }

    return pyq.toObject();
  } catch (error) {
    // If DB update failed after uploading new PDF,
    // clean the newly uploaded file.
    if (uploaded?.public_id) {
      await deletePdf(
        uploaded.public_id
      );
    }

    if (error instanceof ApiError) {
      throw error;
    }

    console.error(
      "Update PYQ failed:",
      error?.message || error
    );

    throw new ApiError(
      500,
      "Unable to update PYQ."
    );
  }
};

// ===============================
// ADMIN PYQ LIST
// ===============================

const getAdminPYQs = async ({
  search = "",
  examName = "",
  year,
} = {}) => {
  const filter = {};

  const normalizedSearch = String(
    search || ""
  ).trim();

  if (normalizedSearch) {
    const regex = new RegExp(
      normalizedSearch.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      ),
      "i"
    );

    filter.$or = [
      {
        examName: regex,
      },
      {
        paperName: regex,
      },
      {
        subject: regex,
      },
    ];
  }

  if (String(examName).trim()) {
    filter.examName =
      String(examName).trim();
  }

  if (
    year !== undefined &&
    year !== ""
  ) {
    filter.year = Number(year);
  }

  const docs = await PYQ.find(filter)
    .select(
      "_id examName year paperName subject description pdfPublicId pdfOriginalName questions createdAt"
    )
    .sort({
      year: -1,
      createdAt: -1,
    })
    .lean();

  return docs.map((item) => ({
    ...item,
    pdfViewUrl: signedPdfUrl(item.pdfPublicId, false),
    pdfDownloadUrl: signedPdfUrl(item.pdfPublicId, true),
  }));
};

// ===============================
// STUDENT PYQ LIST
// ===============================

const getStudentPYQs = async (
  studentId,
  {
    search = "",
    subject = "",
    year,
  } = {}
) => {
  const profile = await Profile.findOne({
    userId: studentId,
  })
    .select("preferredExam")
    .lean();

  const preferredExam = String(
    profile?.preferredExam || ""
  ).trim();

  if (!preferredExam) {
    return {
      preferredExam: "",
      preferenceRequired: true,
      pyqs: [],
    };
  }

  const exactExamRegex = new RegExp(
    `^${preferredExam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
    "i"
  );
  const filter = {
    examName: exactExamRegex,
  };

  if (String(subject).trim()) {
    filter.subject =
      String(subject).trim();
  }

  if (
    year !== undefined &&
    year !== ""
  ) {
    filter.year = Number(year);
  }

  if (String(search).trim()) {
    const regex = new RegExp(
      String(search)
        .trim()
        .replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        ),
      "i"
    );

    filter.$or = [
      {
        paperName: regex,
      },
      {
        subject: regex,
      },
    ];
  }

  const pyqs = await PYQ.find(filter)
    .select(
      "_id examName year paperName subject description pdfOriginalName questions createdAt"
    )
    .sort({
      year: -1,
      createdAt: -1,
    })
    .lean();

  return {
    preferredExam,
    preferenceRequired: false,
    pyqs,
  };
};

// ===============================
// STUDENT SINGLE PYQ
// ===============================

const getStudentPYQ = async (
  studentId,
  id
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(
      400,
      "Invalid PYQ ID."
    );
  }

  const profile = await Profile.findOne({
    userId: studentId,
  })
    .select("preferredExam")
    .lean();

  const preferredExam = String(
    profile?.preferredExam || ""
  ).trim();

  if (!preferredExam) {
    throw new ApiError(
      400,
      "Please set your preferred exam first."
    );
  }

  const pyq = await PYQ.findOne({
    _id: id,
    examName: new RegExp(
      `^${preferredExam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      "i"
    ),
  }).lean();

  if (!pyq) {
    throw new ApiError(
      404,
      "PYQ not found for your preferred exam."
    );
  }

  return {
    ...pyq,
    pdfViewUrl: signedPdfUrl(
      pyq.pdfPublicId,
      false
    ),
    pdfDownloadUrl: signedPdfUrl(
      pyq.pdfPublicId,
      true
    ),
  };
};

// ===============================
// DELETE PYQ
// ===============================

const deletePYQ = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(
      400,
      "Invalid PYQ ID."
    );
  }

  const pyq = await PYQ.findById(id);

  if (!pyq) {
    throw new ApiError(
      404,
      "PYQ not found."
    );
  }

  await deletePdf(
    pyq.pdfPublicId
  );

  await pyq.deleteOne();

  return {
    _id: id,
  };
};

// ===============================
// EXPORTS
// ===============================

module.exports = {
  createPYQ,
  updatePYQ,
  getAdminPYQs,
  getStudentPYQs,
  getStudentPYQ,
  deletePYQ,
};
