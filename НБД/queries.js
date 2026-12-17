// Запуск: mongosh "mongodb://127.0.0.1:27017" --file queries.js
const gradeDb = db.getSiblingDB("hse_nosql_grades");
const semester = "2026-autumn";
const student = "s01";
const teacher = "t01";
const offering = "db-a";
const assessment = "test";
const group = "ПИ-261";
const lowScore = 4;

function show(query, cursor) {
  print(EJSON.stringify({ query, rows: cursor.toArray() }));
}

// 01. Оценки студента за семестр.
show(1, gradeDb.grades.aggregate([
  { $match: { studentId: student } },
  { $lookup: {
    from: "course_offerings", localField: "offeringId",
    foreignField: "_id", as: "course",
  } },
  { $unwind: "$course" },
  { $match: { "course.semester": semester } },
  { $project: {
    _id: 0, course: "$course.title", assessmentCode: 1,
    bestScore: { $max: "$attempts.score" },
  } },
  { $sort: { course: 1, assessmentCode: 1 } },
]));

// 02. Работы выбранного курса и оценки студента.
show(2, gradeDb.course_offerings.aggregate([
  { $match: { _id: offering } },
  { $unwind: "$assessments" },
  { $lookup: {
    from: "grades", localField: "_id", foreignField: "offeringId",
    let: { code: "$assessments.code" },
    pipeline: [
      { $match: { studentId: student, $expr: {
        $eq: ["$assessmentCode", "$$code"],
      } } },
      { $project: { _id: 0, bestScore: { $max: "$attempts.score" } } },
    ],
    as: "grade",
  } },
  { $project: {
    _id: 0, assessment: "$assessments.title",
    bestScore: { $ifNull: [{ $first: "$grade.bestScore" }, null] },
  } },
]));

// 03. Оценки студента ниже порога за семестр.
show(3, gradeDb.grades.aggregate([
  { $match: { studentId: student } },
  { $addFields: { bestScore: { $max: "$attempts.score" } } },
  { $match: { bestScore: { $lt: lowScore } } },
  { $lookup: {
    from: "course_offerings", localField: "offeringId",
    foreignField: "_id", as: "course",
  } },
  { $unwind: "$course" },
  { $match: { "course.semester": semester } },
  { $project: { _id: 0, course: "$course.title", assessmentCode: 1, bestScore: 1 } },
  { $sort: { course: 1, assessmentCode: 1 } },
]));

// 04. Курсы преподавателя за семестр.
show(4, gradeDb.course_offerings.find(
  { teacherId: teacher, semester },
  { _id: 0, title: 1, group: 1 },
).sort({ title: 1, group: 1 }));

// 05. Ведомость выставленных оценок за контрольную.
show(5, gradeDb.grades.aggregate([
  { $match: { offeringId: offering, assessmentCode: assessment } },
  { $lookup: {
    from: "students", localField: "studentId", foreignField: "_id", as: "person",
  } },
  { $unwind: "$person" },
  { $project: {
    _id: 0, name: "$person.name", bestScore: { $max: "$attempts.score" },
  } },
  { $sort: { name: 1 } },
]));

// 06. Распределение выставленных баллов за контрольную.
show(6, gradeDb.grades.aggregate([
  { $match: { offeringId: offering, assessmentCode: assessment } },
  { $addFields: { bestScore: { $max: "$attempts.score" } } },
  { $group: { _id: "$bestScore", students: { $sum: 1 } } },
  { $project: { _id: 0, score: "$_id", students: 1 } },
  { $sort: { score: 1 } },
]));

// 07. Студенты группы, которым ещё не выставили оценку за контрольную.
show(7, gradeDb.students.aggregate([
  { $match: { group } },
  { $lookup: {
    from: "grades", localField: "_id", foreignField: "studentId",
    pipeline: [{ $match: { offeringId: offering, assessmentCode: assessment } }],
    as: "graded",
  } },
  { $match: { "graded.0": { $exists: false } } },
  { $project: { _id: 0, name: 1 } },
  { $sort: { name: 1 } },
]));

// 08. Количество студентов в каждой группе.
show(8, gradeDb.students.aggregate([
  { $group: { _id: "$group", students: { $sum: 1 } } },
  { $project: { _id: 0, group: "$_id", students: 1 } },
  { $sort: { group: 1 } },
]));

// 09. Средний балл по дисциплинам для одной группы за семестр.
show(9, gradeDb.course_offerings.aggregate([
  { $match: { group, semester } },
  { $lookup: {
    from: "grades", localField: "_id", foreignField: "offeringId", as: "grades",
  } },
  { $unwind: "$grades" },
  { $addFields: { bestScore: { $max: "$grades.attempts.score" } } },
  { $group: { _id: "$title", average: { $avg: "$bestScore" } } },
  { $project: { _id: 0, course: "$_id", average: { $round: ["$average", 2] } } },
  { $sort: { course: 1 } },
]));

// 10. Студенты с двумя или более низкими оценками за семестр.
show(10, gradeDb.grades.aggregate([
  { $addFields: { bestScore: { $max: "$attempts.score" } } },
  { $match: { bestScore: { $lt: lowScore } } },
  { $lookup: {
    from: "course_offerings", localField: "offeringId",
    foreignField: "_id", as: "course",
  } },
  { $unwind: "$course" },
  { $match: { "course.semester": semester } },
  { $group: { _id: "$studentId", lowGrades: { $sum: 1 } } },
  { $match: { lowGrades: { $gte: 2 } } },
  { $lookup: {
    from: "students", localField: "_id", foreignField: "_id", as: "person",
  } },
  { $unwind: "$person" },
  { $project: {
    _id: 0, name: "$person.name", group: "$person.group", lowGrades: 1,
  } },
  { $sort: { lowGrades: -1, name: 1 } },
]));

// 11. История попыток и зачтённый балл по одной работе.
show(11, gradeDb.grades.aggregate([
  { $match: {
    studentId: student, offeringId: offering, assessmentCode: assessment,
  } },
  { $project: {
    _id: 0, attempts: 1, bestScore: { $max: "$attempts.score" },
  } },
]));
