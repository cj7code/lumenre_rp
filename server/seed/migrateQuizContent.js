/**
 * OPTIONAL: copy quiz CONTENT from an old standalone NurseQuiz database
 * into the merged database (courses, topics, quizzes, questions).
 *
 * Not migrated on purpose: old student accounts and their attempts. Students
 * now come from the results portal (Student ID + Full Name), and old attempts
 * point at old account ids that no longer exist.
 *
 *   OLD_MONGO_URI="mongodb://.../nursequiz" npm run migrate:quiz
 *
 * Safe to re-run: documents that already exist (same _id) are skipped.
 */
require("dotenv").config();
const mongoose = require("mongoose");

const MAP = [
  ["courses", "quizcourses"],
  ["topics", "quiztopics"],
  ["quizzes", "quizzes"],
  ["questions", "quizquestions"],
];

(async () => {
  if (!process.env.OLD_MONGO_URI || !process.env.MONGO_URI) {
    console.log("Set OLD_MONGO_URI (old NurseQuiz DB) and MONGO_URI (merged DB).");
    process.exit(1);
  }

  const oldDb = await mongoose.createConnection(process.env.OLD_MONGO_URI).asPromise();
  const newDb = await mongoose.createConnection(process.env.MONGO_URI).asPromise();

  for (const [from, to] of MAP) {
    const docs = await oldDb.collection(from).find({}).toArray();
    // Old admin accounts no longer exist, so drop the creator reference
    docs.forEach((d) => delete d.createdBy);
    if (!docs.length) { console.log(`${from}: nothing to copy`); continue; }
    try {
      const res = await newDb.collection(to).insertMany(docs, { ordered: false });
      console.log(`${from} -> ${to}: copied ${res.insertedCount}`);
    } catch (err) {
      const copied = err.result?.insertedCount ?? err.insertedCount ?? 0;
      console.log(`${from} -> ${to}: copied ${copied}, skipped ${docs.length - copied} existing`);
    }
  }

  await oldDb.close();
  await newDb.close();
  process.exit(0);
})();
