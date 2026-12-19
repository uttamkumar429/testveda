/**
 * One-time safe migration script:
 * Copies `negativeMarks` from Question documents into existing TestSnapshot documents
 * that were published before the negativeMarks snapshot fix.
 *
 * Usage (from server/ directory):
 *   node scripts/backfillSnapshotNegativeMarks.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Question = require("../models/Question");
const TestSnapshot = require("../models/TestSnapshot");

async function run() {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("Missing MONGO_URI in server/.env");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB.");

  const snapshots = await TestSnapshot.find({});
  let updatedSnapshots = 0;
  let updatedQuestions = 0;

  for (const snapshot of snapshots) {
    const qIds = snapshot.questions.map((q) => q.questionId).filter(Boolean);
    if (!qIds.length) continue;

    const sourceQuestions = await Question.find({ _id: { $in: qIds } })
      .select("_id negativeMarks")
      .lean();

    const negMap = new Map(
      sourceQuestions.map((q) => [q._id.toString(), Number(q.negativeMarks || 0)])
    );

    let changed = false;
    for (const sq of snapshot.questions) {
      const expectedNeg = negMap.get(sq.questionId?.toString());
      if (expectedNeg !== undefined && Number(sq.negativeMarks || 0) !== expectedNeg) {
        sq.negativeMarks = expectedNeg;
        changed = true;
        updatedQuestions++;
      }
    }

    if (changed) {
      await snapshot.save();
      updatedSnapshots++;
    }
  }

  console.log(
    `Done! Updated ${updatedSnapshots} TestSnapshot(s) and ${updatedQuestions} question entry(s).`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
