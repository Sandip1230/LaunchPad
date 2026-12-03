import Course from '../models/Course.js';
import CourseProgress from '../models/CourseProgress.js';

const parseLessons = (lessons) => {
  if (!Array.isArray(lessons) || !lessons.length || lessons.length > 100) {
    const error = new Error('Add between 1 and 100 lessons to the course');
    error.status = 400;
    throw error;
  }
  return lessons.map((lesson, order) => {
    if (
      !lesson ||
      typeof lesson !== 'object' ||
      typeof lesson.title !== 'string' ||
      typeof lesson.content !== 'string' ||
      !lesson.title.trim() ||
      !lesson.content.trim()
    ) {
      const error = new Error('Every lesson needs a title and learning content');
      error.status = 400;
      throw error;
    }
    return { title: lesson.title.trim(), content: lesson.content.trim(), order };
  });
};

export const getCourses = async (req, res, next) => {
  try {
    const [courses, progress] = await Promise.all([
      Course.find({ projectId: req.project._id }).sort({ createdAt: -1 }).lean(),
      CourseProgress.find({ projectId: req.project._id, user: req.user._id }).lean(),
    ]);
    const progressByCourse = new Map(progress.map((item) => [item.course.toString(), item]));
    res.json({
      success: true,
      courses: courses.map((course) => {
        const courseProgress = progressByCourse.get(course._id.toString());
        const completedLessons = courseProgress?.completedLessons || [];
        return {
          ...course,
          progress: {
            completedCount: completedLessons.length,
            lessonCount: course.lessons.length,
            completedAt: courseProgress?.completedAt || null,
            completedLessonIds: completedLessons.map(String),
          },
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

export const createCourse = async (req, res, next) => {
  try {
    if (typeof req.body.title !== 'string' || !req.body.title.trim()) {
      res.status(400);
      throw new Error('A course title is required');
    }
    const course = await Course.create({
      projectId: req.project._id,
      title: req.body.title,
      description: req.body.description || '',
      lessons: parseLessons(req.body.lessons),
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, course });
  } catch (error) {
    next(error);
  }
};

export const completeLesson = async (req, res, next) => {
  try {
    const course = await Course.findOne({
      _id: req.params.courseId,
      projectId: req.project._id,
    });
    if (!course) {
      res.status(404);
      throw new Error('Course not found in this project');
    }
    const lesson = course.lessons.id(req.params.lessonId);
    if (!lesson) {
      res.status(404);
      throw new Error('Lesson not found in this course');
    }

    const filter = { projectId: req.project._id, course: course._id, user: req.user._id };
    const update = { $addToSet: { completedLessons: lesson._id } };
    let progress;
    try {
      progress = await CourseProgress.findOneAndUpdate(filter, update, {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      progress = await CourseProgress.findOneAndUpdate(filter, update, { new: true });
    }
    const allComplete = course.lessons.every((item) =>
      progress.completedLessons.some((completed) => completed.equals(item._id))
    );
    if (allComplete && !progress.completedAt) {
      progress.completedAt = new Date();
      await progress.save();
    }
    res.json({
      success: true,
      completedLessonIds: progress.completedLessons.map(String),
      completedAt: progress.completedAt,
    });
  } catch (error) {
    next(error);
  }
};

export const getCertificate = async (req, res, next) => {
  try {
    const [course, progress] = await Promise.all([
      Course.findOne({ _id: req.params.courseId, projectId: req.project._id }).select('title lessons'),
      CourseProgress.findOne({
        projectId: req.project._id,
        course: req.params.courseId,
        user: req.user._id,
      }),
    ]);
    if (!course) {
      res.status(404);
      throw new Error('Course not found in this project');
    }
    if (!progress?.completedAt || progress.completedLessons.length < course.lessons.length) {
      res.status(403);
      throw new Error('Complete every lesson before claiming this certificate');
    }
    res.json({
      success: true,
      certificate: {
        id: `${course._id}-${req.user._id}`,
        learner: req.user.name,
        course: course.title,
        project: req.project.name,
        completedAt: progress.completedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
