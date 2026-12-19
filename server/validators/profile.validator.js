const validateProfile = (body) => {
  const errors = [];
 // Education
  if (
    body.education !== undefined &&
    typeof body.education !== "string"
  ) {
    errors.push("Education must be a string.");
  }

  if (
    typeof body.education === "string" &&
    body.education.trim().length > 50
  ) {
    errors.push("Education cannot exceed 50 characters.");
  }
  //Dob
  if (
    body.dob &&
    isNaN(Date.parse(body.dob))
  ) {
    errors.push("Invalid Date of Birth.");
  }
  // Gender
  if (
    body.gender &&
    !["Male", "Female", "Other"].includes(body.gender)
  ) {
    errors.push("Invalid Gender.");
  }
  if (body.preferredExam !== undefined && typeof body.preferredExam !== "string") {
    errors.push("Preferred Exam must be a string.");
  }

  if (typeof body.preferredExam === "string" && body.preferredExam.trim().length > 150) {
    errors.push("Preferred Exam cannot exceed 150 characters.");
  }

  //Bio
  if (
    body.bio &&
    typeof body.bio !== "string"
  ) {
    errors.push("Bio must be a string.");
  }

  if (
    typeof body.bio === "string" &&
    body.bio.length > 250
  ) {
    errors.push(
      "Bio cannot exceed 250 characters."
    );
  }
  return errors;
};

module.exports = validateProfile;