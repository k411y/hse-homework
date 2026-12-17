// Дополнительный пример. Меняет данные после запуска init.js.
const gradeDb = db.getSiblingDB("hse_nosql_grades");
const attemptNumber = 2;
const retake = gradeDb.grades.updateOne(
  {
    studentId: "s02", offeringId: "db-a", assessmentCode: "test",
    $expr: { $eq: [{ $size: "$attempts" }, attemptNumber - 1] },
  },
  {
    $push: {
      attempts: {
        number: Int32(attemptNumber),
        score: Int32(6),
        gradedAt: ISODate("2026-12-01T00:00:00Z"),
      },
    },
  },
);
print(EJSON.stringify({ matched: retake.matchedCount, updated: retake.modifiedCount }));
