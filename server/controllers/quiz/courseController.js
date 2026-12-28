const Course = require('../../models/quiz/QuizCourse');
const Topic = require('../../models/quiz/QuizTopic');
const Quiz = require('../../models/quiz/Quiz');
const Note = require('../../models/Note');
const CourseVideo = require('../../models/quiz/CourseVideo');
const { logActivity } = require('../../utils/quiz/activity');

const createCourse = async (req, res) => {
  const course = await Course.create({ ...req.body, createdBy: req.user._id });
  logActivity('COURSE_CREATED', req, { courseId: course._id, name: course.name });
  res.status(201).json({ course });
};

const listCourses = async (req, res) => {
  const courses = await Course.find().sort({ name: 1 });
  res.json({ courses });
};

// PUT /api/quiz/courses/:id   { name, description }
// Renames a course (and edits its description) without touching its content.
const updateCourse = async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ message: 'A course needs a name.' });
  const course = await Course.findByIdAndUpdate(
    req.params.id,
    { name, description: String(req.body.description || '').trim() },
    { new: true }
  );
  if (!course) return res.status(404).json({ message: 'Course not found.' });
  res.json({ course });
};

// PUT /api/quiz/topics/:id   { name }   (rename a unit)
const updateTopic = async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ message: 'A unit needs a name.' });
  const topic = await Topic.findByIdAndUpdate(req.params.id, { name }, { new: true });
  if (!topic) return res.status(404).json({ message: 'Unit not found.' });
  res.json({ topic });
};

// What a course currently holds
const usageOf = async (courseId) => {
  const [quizzes, notes, videos, topics] = await Promise.all([
    Quiz.countDocuments({ course: courseId }),
    Note.countDocuments({ course: courseId }),
    CourseVideo.countDocuments({ course: courseId }),
    Topic.countDocuments({ course: courseId }),
  ]);
  return { quizzes, notes, videos, units: topics };
};

// GET /api/quiz/courses/:id/usage
const courseUsage = async (req, res) => {
  res.json({ usage: await usageOf(req.params.id) });
};



// A course that still holds quizzes, notes or videos cannot be deleted, so uploaded
// content is never lost or left hidden. Rename the course instead (PUT above).
const deleteCourse = async (req, res) => {
  const usage = await usageOf(req.params.id);
  const parts = [
    usage.quizzes && `${usage.quizzes} quiz${usage.quizzes === 1 ? '' : 'zes'}`,
    usage.notes && `${usage.notes} note${usage.notes === 1 ? '' : 's'}`,
    usage.videos && `${usage.videos} video${usage.videos === 1 ? '' : 's'}`,
  ].filter(Boolean);
  if (parts.length) {
    return res.status(409).json({
      message: `This course still has ${parts.join(', ')}. To protect them it can't be deleted. Rename it instead, or remove its content first.`,
      usage,
    });
  }
  await Course.findByIdAndDelete(req.params.id);
  await Topic.deleteMany({ course: req.params.id });
  res.json({ message: 'Course deleted' });
};


const createTopic = async (req, res) => {
  const topic = await Topic.create(req.body); // { name, course }
  logActivity('TOPIC_CREATED', req, { topicId: topic._id });
  res.status(201).json({ topic });
};

const listTopics = async (req, res) => {
  const filter = {};
  if (req.query.course) filter.course = req.query.course;
  const topics = await Topic.find(filter).populate('course', 'name').lean();
  // Natural order, so "Unit 2" comes before "Unit 10"
  topics.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  res.json({ topics });
};

// Removing a unit keeps its content: quizzes, notes and videos move to "General"
const deleteTopic = async (req, res) => {
  const id = req.params.id;
  await Promise.all([
    Quiz.updateMany({ topic: id }, { $unset: { topic: 1 } }),
    Note.updateMany({ topic: id }, { $set: { topic: null } }),
    CourseVideo.updateMany({ topic: id }, { $set: { topic: null } }),
  ]);
  await Topic.findByIdAndDelete(id);
  res.json({ message: 'Unit deleted' });
};


module.exports = {
  createCourse, listCourses, updateCourse, deleteCourse, courseUsage,
  createTopic, listTopics, updateTopic, deleteTopic,
};