// Запуск: mongosh "mongodb://127.0.0.1:27017" --file init.js
const gradeDb = db.getSiblingDB("hse_nosql_grades");
const term = "2026-autumn";
const text = { bsonType: "string", minLength: 1 };
const score = { bsonType: "int", minimum: 0, maximum: 10 };

function objectSchema(properties) {
  return { bsonType: "object", required: Object.keys(properties), properties };
}

function createCollection(name, fields) {
  if (gradeDb.getCollectionInfos({ name }).length === 0) {
    gradeDb.createCollection(name, {
      validator: { $jsonSchema: objectSchema(fields) },
    });
  }
}

function seed(name, documents) {
  // Существующие записи сохраняются при повторном запуске.
  gradeDb.getCollection(name).bulkWrite(documents.map(({ _id, ...fields }) => ({
    updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true },
  })));
}

createCollection("students", { _id: text, name: text, group: text });
createCollection("teachers", { _id: text, name: text });
createCollection("course_offerings", {
  _id: text, title: text, semester: text, group: text, teacherId: text,
  assessments: {
    bsonType: "array",
    minItems: 1,
    items: objectSchema({ code: text, title: text }),
  },
});
createCollection("grades", {
  _id: text, studentId: text, offeringId: text, assessmentCode: text,
  attempts: {
    bsonType: "array",
    minItems: 1,
    items: objectSchema({
      number: { bsonType: "int", minimum: 1 },
      score,
      gradedAt: { bsonType: "date" },
    }),
  },
});

gradeDb.grades.createIndex(
  { studentId: 1, offeringId: 1, assessmentCode: 1 }, { unique: true },
);
gradeDb.grades.createIndex({ offeringId: 1, assessmentCode: 1 });
gradeDb.course_offerings.createIndex({ teacherId: 1, semester: 1 });
gradeDb.students.createIndex({ group: 1 });

const groupA = "ПИ-261";
const groupB = "ПИ-262";
seed("students", [
  { _id: "s01", name: "Анна Белова", group: groupA },
  { _id: "s02", name: "Илья Волков", group: groupA },
  { _id: "s03", name: "Мария Громова", group: groupA },
  { _id: "s04", name: "Денис Крылов", group: groupA },
  { _id: "s05", name: "Ольга Орлова", group: groupA },
  { _id: "s06", name: "Ева Петрова", group: groupB },
  { _id: "s07", name: "Лев Романов", group: groupB },
  { _id: "s08", name: "Нина Сафонова", group: groupB },
  { _id: "s09", name: "Глеб Фомин", group: groupB },
  { _id: "s10", name: "Вера Яшина", group: groupB },
]);

seed("teachers", [
  { _id: "t01", name: "Елена Соколова" },
  { _id: "t02", name: "Андрей Лебедев" },
]);

const databaseCourse = {
  title: "Базы данных",
  semester: term,
  teacherId: "t01",
  assessments: [
    { code: "test", title: "Контрольная работа" },
    { code: "project", title: "Проект" },
  ],
};
const algorithmCourse = {
  title: "Алгоритмы",
  semester: term,
  teacherId: "t02",
  assessments: [
    { code: "test", title: "Контрольная работа" },
    { code: "practice", title: "Практическая работа" },
  ],
};
seed("course_offerings", [
  { _id: "db-a", group: groupA, ...databaseCourse },
  { _id: "db-b", group: groupB, ...databaseCourse },
  { _id: "algo-a", group: groupA, ...algorithmCourse },
  { _id: "algo-b", group: groupB, ...algorithmCourse },
]);

function grade(studentId, offeringId, assessmentCode, scores) {
  const firstDate = assessmentCode === "test" ? "2026-10-19" : "2026-11-16";
  return {
    _id: [studentId, offeringId, assessmentCode].join(":"),
    studentId,
    offeringId,
    assessmentCode,
    attempts: scores.map((value, index) => ({
      number: Int32(index + 1),
      score: Int32(value),
      gradedAt: ISODate(index === 0 ? firstDate : "2026-11-26"),
    })),
  };
}

const results = [
  // Студент, курс, код работы, баллы попыток по порядку.
  ["s01", "db-a", "test", [3, 7]],
  ["s02", "db-a", "test", [2]],
  ["s02", "db-a", "project", [3]],
  ["s03", "db-a", "test", [7]],
  ["s03", "db-a", "project", [9]],
  ["s04", "db-a", "project", [0]],
  ["s05", "db-a", "test", [9]],
  ["s05", "db-a", "project", [8]],
  ["s01", "algo-a", "test", [3]],
  ["s01", "algo-a", "practice", [8]],
  ["s02", "algo-a", "test", [6]],
  ["s02", "algo-a", "practice", [5]],
  ["s03", "algo-a", "test", [7]],
  ["s04", "algo-a", "test", [4]],
  ["s04", "algo-a", "practice", [6]],
  ["s05", "algo-a", "test", [9]],
  ["s06", "db-b", "test", [8]],
  ["s06", "db-b", "project", [9]],
  ["s07", "db-b", "test", [5]],
  ["s07", "db-b", "project", [6]],
  ["s08", "db-b", "test", [3, 2]],
  ["s08", "db-b", "project", [4]],
  ["s09", "db-b", "test", [10]],
  ["s10", "db-b", "project", [7]],
  ["s06", "algo-b", "test", [8]],
  ["s07", "algo-b", "practice", [6]],
  ["s08", "algo-b", "test", [4]],
  ["s09", "algo-b", "test", [9]],
  ["s10", "algo-b", "test", [7]],
  ["s10", "algo-b", "practice", [8]],
];
seed("grades", results.map((row) => grade(...row)));

print(EJSON.stringify({
  database: gradeDb.getName(),
  students: gradeDb.students.countDocuments(),
  teachers: gradeDb.teachers.countDocuments(),
  courseOfferings: gradeDb.course_offerings.countDocuments(),
  grades: gradeDb.grades.countDocuments(),
}));
