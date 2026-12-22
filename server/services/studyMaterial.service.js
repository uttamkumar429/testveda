const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");

const StudyMaterial = require("../models/StudyMaterial");
const Profile = require("../models/Profile");
const ApiError = require("../utils/ApiError");
const { getStudentAccessStatus } = require("./access.service");
const { notifyStudentsByExams } = require("./notification.service");

const CLOUDINARY_FOLDER = "AbhyasVeda/study-materials";
const SIGNED_URL_TTL_SECONDS = 10 * 60;

const escapeRegex = (value = "") => {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const normalizeString = (value, maxLength) => {
  return String(value || "")
    .trim()
    .slice(0, maxLength);
};

const normalizeExamCategories = (examCategories, examCategory) => {
  const list = [];
  if (Array.isArray(examCategories)) {
    for (const item of examCategories) {
      const clean = normalizeString(item, 100);
      if (clean && !list.includes(clean)) list.push(clean);
    }
  }
  const single = normalizeString(examCategory, 100);
  if (single && !list.includes(single)) {
    list.push(single);
  }
  if (list.includes("ALL")) {
    return ["ALL"];
  }
  return list;
};

const getEffectiveCategories = (material) => {
  if (Array.isArray(material.examCategories) && material.examCategories.length > 0) {
    return material.examCategories;
  }
  if (material.examCategory) {
    return [material.examCategory];
  }
  return [];
};

const assertValidPdf = (file, label = "selected") => {
  if (!file?.buffer) {
    throw new ApiError(400, `Please select a valid ${label} PDF file.`);
  }
  const sig = file.buffer.subarray(0, 5).toString("ascii");
  if (sig !== "%PDF-") {
    throw new ApiError(400, `The ${label} file is not a valid PDF.`);
  }
};

const uploadPdfBuffer = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: CLOUDINARY_FOLDER,
        resource_type: "raw",
        type: "authenticated",
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      }
    );
    uploadStream.end(file.buffer);
  });
};

const deleteCloudinaryPdf = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "raw",
      type: "authenticated",
    });
  } catch (error) {
    console.error(
      "Study material Cloudinary delete failed:",
      error?.message || error
    );
  }
};

const generateSignedPdfUrl = (publicId) => {
  if (!publicId) {
    throw new ApiError(
      500,
      "Study material file is not configured correctly."
    );
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS;

  try {
    return cloudinary.utils.private_download_url(publicId, "pdf", {
      resource_type: "raw",
      type: "authenticated",
      secure: true,
      attachment: false,
      expires_at: expiresAt,
    });
  } catch (error) {
    console.error(
      "Signed study material URL generation failed:",
      error?.message || error
    );
    throw new ApiError(500, "Unable to generate study material access URL.");
  }
};

const extractLanguageMeta = (material) => {
  const enId =
    material.englishPublicId || (!material.hindiPublicId ? material.publicId : "");
  const hiId = material.hindiPublicId || "";
  const hasEnglish = Boolean(enId);
  const hasHindi = Boolean(hiId);
  const availableLanguages = [];
  if (hasEnglish) availableLanguages.push("en");
  if (hasHindi) availableLanguages.push("hi");
  return { enId, hiId, hasEnglish, hasHindi, availableLanguages };
};

const getStudentPreferredExam = async (studentId) => {
  const profile = await Profile.findOne({ userId: studentId })
    .select("preferredExam")
    .lean();
  return String(profile?.preferredExam || "").trim();
};

// =========================================
// CREATE (Bilingual + Multi-Exam Targeting)
// =========================================
const createStudyMaterial = async ({
  title,
  description,
  examCategory,
  examCategories,
  subject,
  chapter,
  isPaid,
  englishFile,
  hindiFile,
  file,
  createdBy,
}) => {
  if (!mongoose.isValidObjectId(createdBy)) {
    throw new ApiError(400, "Invalid creator ID.");
  }

  const enFile = englishFile || file || null;
  const hiFile = hindiFile || null;

  if (!enFile && !hiFile) {
    throw new ApiError(
      400,
      "Please select at least one PDF file (English and/or Hindi)."
    );
  }

  if (enFile) assertValidPdf(enFile, "English");
  if (hiFile) assertValidPdf(hiFile, "Hindi");

  const fallbackName = enFile?.originalname || hiFile?.originalname || "";
  const normalizedTitle = normalizeString(title || fallbackName, 150);
  const normalizedDescription = normalizeString(description, 500);
  const normalizedCategories = normalizeExamCategories(
    examCategories,
    examCategory
  );
  const normalizedSubject = normalizeString(subject, 100);
  const normalizedChapter = normalizeString(chapter, 150);

  if (!normalizedTitle) {
    throw new ApiError(400, "Study material title is required.");
  }
  if (normalizedCategories.length === 0) {
    throw new ApiError(400, "Please select at least one Target Exam.");
  }
  if (!normalizedSubject) {
    throw new ApiError(400, "Subject is required.");
  }

  const paid = String(isPaid) === "true" || isPaid === true;

  let uploadedEn = null;
  let uploadedHi = null;

  try {
    const [enRes, hiRes] = await Promise.all([
      enFile ? uploadPdfBuffer(enFile) : Promise.resolve(null),
      hiFile ? uploadPdfBuffer(hiFile) : Promise.resolve(null),
    ]);
    uploadedEn = enRes;
    uploadedHi = hiRes;

    const englishPublicId = uploadedEn?.public_id || "";
    const hindiPublicId = uploadedHi?.public_id || "";
    const primaryPublicId = englishPublicId || hindiPublicId;

    if (!primaryPublicId) {
      throw new ApiError(500, "PDF upload failed.");
    }

    const material = await StudyMaterial.create({
      title: normalizedTitle,
      description: normalizedDescription,
      examCategory: normalizedCategories[0],
      examCategories: normalizedCategories,
      subject: normalizedSubject,
      chapter: normalizedChapter,
      isPaid: paid,
      publicId: primaryPublicId,
      resourceType: "raw",
      originalName: enFile?.originalname || hiFile?.originalname || "",
      englishPublicId,
      englishOriginalName: enFile?.originalname || "",
      hindiPublicId,
      hindiOriginalName: hiFile?.originalname || "",
      createdBy,
    });

    const obj = material.toObject();
    const meta = extractLanguageMeta(obj);

    // Fire exam-targeted notification asynchronously (non-blocking)
    const langLabel =
      meta.hasEnglish && meta.hasHindi
        ? "English & à¤¹à¤¿à¤‚à¤¦à¥€"
        : meta.hasHindi
          ? "à¤¹à¤¿à¤‚à¤¦à¥€"
          : "English";
    notifyStudentsByExams({
      examCategories: normalizedCategories,
      type: "STUDY_MATERIAL",
      priority: "NORMAL",
      title: `New Study Notes: ${normalizedTitle}`,
      message: `${normalizedSubject}${
        normalizedChapter ? ` â€” ${normalizedChapter}` : ""
      } (${langLabel}) PDF is now available in Study Notes.`,
      relatedId: material._id,
      relatedModel: "StudyMaterial",
      actionUrl: "/student/study-materials",
    }).catch((err) =>
      console.error("Study material auto-notification failed:", err?.message || err)
    );
    return {
      ...obj,
      examCategories: getEffectiveCategories(obj),
      hasEnglish: meta.hasEnglish,
      hasHindi: meta.hasHindi,
      availableLanguages: meta.availableLanguages,
    };
  } catch (error) {
    if (uploadedEn?.public_id) await deleteCloudinaryPdf(uploadedEn.public_id);
    if (uploadedHi?.public_id) await deleteCloudinaryPdf(uploadedHi.public_id);

    if (error instanceof ApiError) throw error;

    console.error("Create study material failed:", error?.message || error);
    throw new ApiError(500, "Unable to create study material.");
  }
};

// =========================================
// ADMIN LIST
// =========================================
const getAdminStudyMaterials = async ({
  page = 1,
  limit = 10,
  search = "",
  subject = "",
  examCategory = "",
  isPaid,
}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (safePage - 1) * safeLimit;
  const andClauses = [];

  const normalizedSearch = String(search || "").trim();
  if (normalizedSearch) {
    const searchRegex = new RegExp(escapeRegex(normalizedSearch), "i");
    andClauses.push({
      $or: [
        { title: searchRegex },
        { subject: searchRegex },
        { chapter: searchRegex },
        { examCategory: searchRegex },
        { examCategories: searchRegex },
      ],
    });
  }

  const normalizedExam = String(examCategory || "").trim();
  if (normalizedExam) {
    const examRegex = new RegExp(`^${escapeRegex(normalizedExam)}$`, "i");
    andClauses.push({
      $or: [{ examCategories: examRegex }, { examCategory: examRegex }],
    });
  }

  const normalizedSubject = String(subject || "").trim();
  if (normalizedSubject) {
    andClauses.push({
      subject: new RegExp(`^${escapeRegex(normalizedSubject)}$`, "i"),
    });
  }

  if (isPaid === true || isPaid === false) {
    andClauses.push({ isPaid });
  }

  const filter = andClauses.length > 0 ? { $and: andClauses } : {};

  const [materials, total] = await Promise.all([
    StudyMaterial.find(filter)
      .select(
        "_id title description examCategory examCategories subject chapter isPaid originalName publicId englishPublicId englishOriginalName hindiPublicId hindiOriginalName createdAt updatedAt"
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    StudyMaterial.countDocuments(filter),
  ]);

  return {
    materials: materials.map((m) => {
      const meta = extractLanguageMeta(m);
      return {
        _id: m._id,
        title: m.title,
        description: m.description,
        examCategory: m.examCategory || "",
        examCategories: getEffectiveCategories(m),
        subject: m.subject,
        chapter: m.chapter,
        isPaid: m.isPaid,
        originalName: m.originalName,
        englishOriginalName: m.englishOriginalName || "",
        hindiOriginalName: m.hindiOriginalName || "",
        hasEnglish: meta.hasEnglish,
        hasHindi: meta.hasHindi,
        availableLanguages: meta.availableLanguages,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
      };
    }),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

// =========================================
// STUDENT LIST (Strictly Exam-Preference Scoped)
// =========================================
const getStudentStudyMaterials = async (
  studentId,
  { page = 1, limit = 100, search = "", subject = "" } = {}
) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  const skip = (safePage - 1) * safeLimit;

  const preferredExam = await getStudentPreferredExam(studentId);

  const andClauses = [];

  if (preferredExam) {
    const exactRegex = new RegExp(`^${escapeRegex(preferredExam)}$`, "i");
    andClauses.push({
      $or: [
        { examCategories: exactRegex },
        { examCategories: "ALL" },
        { examCategory: exactRegex },
        { examCategory: "ALL" },
      ],
    });
  } else {
    const accessStatus = await getStudentAccessStatus(studentId);
    return {
      preferredExam: "",
      materials: [],
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: 0,
        totalPages: 0,
      },
      access: {
        trial: accessStatus.trial,
        subscription: accessStatus.subscription,
        premiumAccess: accessStatus.premiumAccess,
        accessType: accessStatus.accessType,
      },
    };
  }

  const normalizedSearch = String(search || "").trim();
  if (normalizedSearch) {
    const searchRegex = new RegExp(escapeRegex(normalizedSearch), "i");
    andClauses.push({
      $or: [
        { title: searchRegex },
        { subject: searchRegex },
        { chapter: searchRegex },
      ],
    });
  }

  const normalizedSubject = String(subject || "").trim();
  if (normalizedSubject) {
    andClauses.push({
      subject: new RegExp(`^${escapeRegex(normalizedSubject)}$`, "i"),
    });
  }

  const filter = andClauses.length > 0 ? { $and: andClauses } : {};

  const [materials, total, accessStatus] = await Promise.all([
    StudyMaterial.find(filter)
      .select(
        "_id title description examCategory examCategories subject chapter isPaid originalName publicId englishPublicId hindiPublicId createdAt"
      )
      .sort({ subject: 1, createdAt: 1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    StudyMaterial.countDocuments(filter),
    getStudentAccessStatus(studentId),
  ]);

  return {
    preferredExam,
    materials: materials.map((material) => {
      const allowed = !material.isPaid || Boolean(accessStatus.premiumAccess);
      const meta = extractLanguageMeta(material);
      return {
        _id: material._id,
        title: material.title,
        description: material.description,
        examCategory: material.examCategory || "",
        examCategories: getEffectiveCategories(material),
        subject: material.subject,
        chapter: material.chapter,
        isPaid: material.isPaid,
        originalName: material.originalName,
        createdAt: material.createdAt,
        hasEnglish: meta.hasEnglish,
        hasHindi: meta.hasHindi,
        availableLanguages: meta.availableLanguages,
        accessAllowed: allowed,
        accessType: material.isPaid
          ? allowed
            ? accessStatus.accessType
            : "SUBSCRIPTION_REQUIRED"
          : "FREE",
      };
    }),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
    access: {
      trial: accessStatus.trial,
      subscription: accessStatus.subscription,
      premiumAccess: accessStatus.premiumAccess,
      accessType: accessStatus.accessType,
    },
  };
};

// =========================================
// STUDENT SINGLE MATERIAL (Exam + Language Scoped)
// =========================================
const getStudentStudyMaterial = async (studentId, materialId, requestedLang) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }
  if (!mongoose.isValidObjectId(materialId)) {
    throw new ApiError(400, "Invalid study material ID.");
  }

  const material = await StudyMaterial.findById(materialId).lean();
  if (!material) {
    throw new ApiError(404, "Study material not found.");
  }

  const preferredExam = await getStudentPreferredExam(studentId);
  const categories = getEffectiveCategories(material);
  if (categories.length > 0 && !categories.includes("ALL") && preferredExam) {
    const matched = categories.some(
      (cat) => cat.toLowerCase() === preferredExam.toLowerCase()
    );
    if (!matched) {
      throw new ApiError(
        403,
        `This study material is not assigned to ${preferredExam}. Update your Exam Preference in Profile to access it.`
      );
    }
  }

  const accessStatus = await getStudentAccessStatus(studentId);
  if (material.isPaid && !accessStatus.premiumAccess) {
    throw new ApiError(
      403,
      "Premium access is required to open this study material."
    );
  }

  const meta = extractLanguageMeta(material);
  const viewerUrls = {};
  if (meta.enId) viewerUrls.en = generateSignedPdfUrl(meta.enId);
  if (meta.hiId) viewerUrls.hi = generateSignedPdfUrl(meta.hiId);

  const normalizedLang = String(requestedLang || "").toLowerCase();
  let activeLanguage = "en";
  if (normalizedLang === "hi" && viewerUrls.hi) {
    activeLanguage = "hi";
  } else if (normalizedLang === "en" && viewerUrls.en) {
    activeLanguage = "en";
  } else if (viewerUrls.en) {
    activeLanguage = "en";
  } else if (viewerUrls.hi) {
    activeLanguage = "hi";
  }

  const viewerUrl = viewerUrls[activeLanguage] || "";

  return {
    _id: material._id,
    title: material.title,
    description: material.description,
    examCategory: material.examCategory || "",
    examCategories: categories,
    subject: material.subject,
    chapter: material.chapter,
    isPaid: material.isPaid,
    originalName: material.originalName,
    createdAt: material.createdAt,
    hasEnglish: meta.hasEnglish,
    hasHindi: meta.hasHindi,
    availableLanguages: meta.availableLanguages,
    activeLanguage,
    viewerUrl,
    viewerUrls,
    expiresIn: SIGNED_URL_TTL_SECONDS,
    accessType: material.isPaid ? accessStatus.accessType : "FREE",
  };
};

// =========================================
// DELETE (Deletes both English & Hindi PDFs)
// =========================================
const deleteStudyMaterial = async (materialId) => {
  if (!mongoose.isValidObjectId(materialId)) {
    throw new ApiError(400, "Invalid study material ID.");
  }

  const material = await StudyMaterial.findById(materialId);
  if (!material) {
    throw new ApiError(404, "Study material not found.");
  }

  await StudyMaterial.deleteOne({ _id: materialId });

  const idsToDelete = Array.from(
    new Set(
      [material.publicId, material.englishPublicId, material.hindiPublicId].filter(
        Boolean
      )
    )
  );
  await Promise.all(idsToDelete.map((pid) => deleteCloudinaryPdf(pid)));

  return { deletedId: materialId };
};

module.exports = {
  createStudyMaterial,
  getAdminStudyMaterials,
  getStudentStudyMaterials,
  getStudentStudyMaterial,
  deleteStudyMaterial,
};

