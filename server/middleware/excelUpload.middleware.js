const multer = require("multer");
const ApiError = require("../utils/ApiError");

const ALLOWED_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/octet-stream",
];

const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (req, file, cb) => {
    const isXlsxName =
      typeof file.originalname === "string" &&
      file.originalname.toLowerCase().endsWith(".xlsx");

    if (isXlsxName || ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
      return;
    }

    cb(new ApiError(400, "Only .xlsx Excel files are supported for bulk import."));
  },
});

module.exports = excelUpload;
