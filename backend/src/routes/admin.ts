import { Router } from "express";
import { z } from "zod";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/http.js";
import { mapProfile } from "../utils/db.js";

const booleanFromQuery = z.enum(["true", "false"]).transform((value) => value === "true");
const uuidSchema = z.string().uuid();

const subjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  is_active: z.boolean().optional()
});

const topicSchema = z.object({
  subject_id: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  is_active: z.boolean().optional()
});

const examBaseSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(2000).nullable().optional(),
  subject_id: z.string().uuid().nullable().optional(),
  duration_minutes: z.number().int().min(1),
  total_marks: z.number().nonnegative(),
  passing_marks: z.number().nonnegative(),
  negative_marking: z.boolean().default(false),
  start_date: z.string().datetime().nullable().optional(),
  end_date: z.string().datetime().nullable().optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  shuffle_questions: z.boolean().default(false),
  shuffle_options: z.boolean().default(false),
  allow_review: z.boolean().default(true),
  proctoring_enabled: z.boolean().default(false),
  webcam_required: z.boolean().default(false),
  camera_denied_action: z.enum(["warn", "block"]).default("warn"),
  fullscreen_required: z.boolean().default(false),
  max_tab_switches: z.number().int().min(0).default(3),
  attempt_limit: z.number().int().min(1).default(1),
  instructions: z.string().trim().max(5000).nullable().optional(),
  is_active: z.boolean().default(true)
});

const examSchema = examBaseSchema
  .refine((data) => !data.end_date || !data.start_date || data.end_date >= data.start_date, {
      message: "End date must be after start date.",
      path: ["end_date"]
    })
  .refine((data) => data.passing_marks <= data.total_marks, {
    message: "Passing marks cannot exceed total marks.",
    path: ["passing_marks"]
  });

const examUpdateSchema = examBaseSchema.partial().refine(
  (data) => !data.end_date || !data.start_date || data.end_date >= data.start_date,
  {
    message: "End date must be after start date.",
    path: ["end_date"]
  }
);

const questionSchema = z.object({
  subject_id: z.string().uuid(),
  topic_id: z.string().uuid().nullable().optional(),
  question_text: z.string().trim().min(3),
  question_image_url: z.string().url().nullable().optional(),
  options: z.array(z.string().trim().min(1)).length(4),
  option_images: z.array(z.string().url().nullable()).length(4).nullable().optional(),
  correct_answer: z.number().int().min(0).max(3),
  difficulty: z.enum(["easy", "medium", "hard"]),
  marks: z.number().positive(),
  negative_marks: z.number().nonnegative().default(0),
  explanation: z.string().trim().max(2000).nullable().optional(),
  is_active: z.boolean().default(true)
});

const jsonImportSchema = z.object({
  subject: z.object({ name: z.string().trim().min(2).max(120), is_active: z.boolean().default(true) }),
  topics: z.array(z.object({ name: z.string().trim().min(2).max(120), is_active: z.boolean().default(true) })).min(1),
  exam: z.object({
    title: z.string().trim().min(3).max(180),
    description: z.string().trim().max(2000).nullable().optional(),
    duration_minutes: z.number().int().min(1),
    total_marks: z.number().nonnegative(),
    passing_marks: z.number().nonnegative(),
    negative_marking: z.boolean().default(false),
    status: z.enum(["draft", "published"]).default("draft"),
    shuffle_questions: z.boolean().default(false),
    shuffle_options: z.boolean().default(false),
    allow_review: z.boolean().default(true),
    proctoring_enabled: z.boolean().default(false),
    webcam_required: z.boolean().default(false),
    camera_denied_action: z.enum(["warn", "block"]).default("warn"),
    fullscreen_required: z.boolean().default(false),
    max_tab_switches: z.number().int().min(0).default(3),
    attempt_limit: z.number().int().min(1).default(1),
    instructions: z.string().trim().max(5000).nullable().optional(),
    is_active: z.boolean().default(true)
  }).refine((exam) => exam.passing_marks <= exam.total_marks, {
    message: "Passing marks cannot exceed total marks.",
    path: ["passing_marks"]
  }),
  questions: z.array(z.object({
    topic: z.string().trim().min(2).max(120),
    question_text: z.string().trim().min(3),
    options: z.array(z.string().trim().min(1)).length(4),
    correct_answer: z.number().int().min(0).max(3),
    difficulty: z.enum(["easy", "medium", "hard"]),
    marks: z.number().positive(),
    negative_marks: z.number().nonnegative().default(0),
    explanation: z.string().trim().max(2000).nullable().optional(),
    is_active: z.boolean().default(true)
  })).min(1)
});

const examQuestionAttachSchema = z.object({
  question_ids: z.array(z.string().uuid()).min(1)
});

const reorderSchema = z.object({
  question_ids: z.array(z.string().uuid()).min(1)
});

function cleanNullableString(value?: string | null) {
  if (value === undefined) return undefined;
  return value ? value : null;
}

async function notifyExamPublished(exam: { id:string; title:string }) {
  const { data: students } = await supabase.from("profiles").select("id").eq("role", "student").eq("account_status", "active");
  if (students?.length) await supabase.from("notifications").upsert(students.map(student => ({
    user_id: student.id, type: "exam_published", title: "New exam published",
    message: `${exam.title} is now available.`, link: `/app/exams/${exam.id}`,
    event_key: `exam_published:${exam.id}`
  })), { onConflict: "user_id,event_key", ignoreDuplicates: true });
}

async function fetchExamQuestionCount(examId: string) {
  const { count, error } = await supabase
    .from("exam_questions")
    .select("*", { count: "exact", head: true })
    .eq("exam_id", examId);

  if (error) throw new AppError(500, "Unable to load exam question count.");
  return count || 0;
}

async function fetchExamPreview(examId: string) {
  const { data: exam, error: examError } = await supabase.from("exams").select("*").eq("id", examId).maybeSingle();
  if (examError || !exam) throw new AppError(404, "Exam not found.");

  const { data: links, error: linkError } = await supabase
    .from("exam_questions")
    .select("question_id, display_order")
    .eq("exam_id", examId)
    .order("display_order", { ascending: true });
  if (linkError) throw new AppError(500, "Unable to load exam questions.");

  const questionIds = (links || []).map((link) => link.question_id);
  const { data: questions, error: questionsError } = questionIds.length
    ? await supabase
        .from("questions")
        .select("id, question_text, difficulty, marks, negative_marks, subject_id, topic_id, is_active")
        .in("id", questionIds)
    : { data: [] as any[], error: null };
  if (questionsError) throw new AppError(500, "Unable to load exam question details.");

  const questionsById = new Map((questions || []).map((question) => [question.id, question]));
  return {
    ...exam,
    is_published: exam.status === "published",
    question_count: links?.length || 0,
    questions: (links || []).map((link) => ({
      ...questionsById.get(link.question_id),
      display_order: link.display_order
    }))
  };
}

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);
adminRouter.param("id", (req, _res, next, value) => {
  try {
    uuidSchema.parse(value);
    next();
  } catch (error) {
    next(error);
  }
});
adminRouter.param("questionId", (req, _res, next, value) => {
  try {
    uuidSchema.parse(value);
    next();
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/dashboard", async (_req, res, next) => {
  try {
    const [students, activeStudents, exams, publishedExams, draftExams, questions, attempts, recentUsers, submittedScores, activeRooms, suspiciousCases, highRiskCases, recentSubmissions] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student").eq("account_status", "active"),
      supabase.from("exams").select("*", { count: "exact", head: true }),
      supabase.from("exams").select("*", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("exams").select("*", { count: "exact", head: true }).eq("status", "draft"),
      supabase.from("questions").select("*", { count: "exact", head: true }),
      supabase.from("exam_attempts").select("*", { count: "exact", head: true }).eq("status", "submitted"),
      supabase.from("profiles").select("id, full_name, email, created_at, role").order("created_at", { ascending: false }).limit(5),
      supabase.from("exam_attempts").select("percentage").eq("status", "submitted"),
      supabase.from("multiplayer_rooms").select("*", { count: "exact", head: true }).in("status", ["open", "countdown", "in_progress"]),
      supabase.from("proctoring_reports").select("*", { count: "exact", head: true }).in("risk_level", ["Suspicious", "High Risk"]),
      supabase.from("proctoring_reports").select("*", { count: "exact", head: true }).eq("risk_level", "High Risk"),
      supabase.from("exam_attempts").select("id,percentage,submitted_at,profiles(full_name),exams(title)").eq("status", "submitted").order("submitted_at", { ascending: false }).limit(5)
    ]);

    if ([students, activeStudents, exams, publishedExams, draftExams, questions, attempts, recentUsers, submittedScores, activeRooms, suspiciousCases, highRiskCases, recentSubmissions].some((result) => result.error)) {
      throw new AppError(500, "Unable to load dashboard metrics.");
    }
    const scores = submittedScores.data || [];

    res.json({
      total_students: students.count || 0,
      active_students: activeStudents.count || 0,
      total_exams: exams.count || 0,
      published_exams: publishedExams.count || 0,
      draft_exams: draftExams.count || 0,
      total_questions: questions.count || 0,
      total_attempts: attempts.count || 0,
      average_score: scores.length ? Number((scores.reduce((sum, row) => sum + Number(row.percentage || 0), 0) / scores.length).toFixed(1)) : 0,
      active_multiplayer_rooms: activeRooms.count || 0,
      suspicious_attempts: suspiciousCases.count || 0,
      high_risk_cases: highRiskCases.count || 0,
      recent_registrations: recentUsers.data || [],
      recent_submissions: recentSubmissions.data || []
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/users", async (req, res, next) => {
  try {
    const search = (req.query.search?.toString() || "").trim();
    let query = supabase
      .from("profiles")
      .select("id, full_name, email, institution, college, role, created_at, last_login, account_status")
      .order("created_at", { ascending: false });

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw new AppError(500, "Unable to load users.");
    res.json({ users: (data || []).map(mapProfile) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/subjects", async (req, res, next) => {
  try {
    const search = (req.query.search?.toString() || "").trim();
    const isActive = req.query.is_active ? booleanFromQuery.parse(req.query.is_active) : undefined;
    let query = supabase.from("subjects").select("*").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    if (typeof isActive === "boolean") query = query.eq("is_active", isActive);
    const { data, error } = await query;
    if (error) throw new AppError(500, "Unable to load subjects.");
    res.json({ subjects: data || [] });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/subjects", async (req, res, next) => {
  try {
    const body = subjectSchema.parse(req.body);
    const { data, error } = await supabase.from("subjects").insert(body).select().single();
    if (error) throw new AppError(400, "Unable to create subject.");
    res.status(201).json({ subject: data, message: "Subject created successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/subjects/:id", async (req, res, next) => {
  try {
    const body = subjectSchema.partial().parse(req.body);
    const { data, error } = await supabase.from("subjects").update(body).eq("id", req.params.id).select().maybeSingle();
    if (error || !data) throw new AppError(404, "Subject not found.");
    res.json({ subject: data, message: "Subject updated successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/subjects/:id", async (req, res, next) => {
  try {
    const { error } = await supabase.from("subjects").delete().eq("id", req.params.id);
    if (error) throw new AppError(409, "Subject could not be deleted because it is still in use.");
    res.json({ message: "Subject deleted successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/topics", async (req, res, next) => {
  try {
    const search = (req.query.search?.toString() || "").trim();
    const subjectId = req.query.subject_id?.toString();
    const isActive = req.query.is_active ? booleanFromQuery.parse(req.query.is_active) : undefined;
    let query = supabase.from("topics").select("*").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    if (subjectId) query = query.eq("subject_id", subjectId);
    if (typeof isActive === "boolean") query = query.eq("is_active", isActive);
    const { data, error } = await query;
    if (error) throw new AppError(500, "Unable to load topics.");
    res.json({ topics: data || [] });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/topics", async (req, res, next) => {
  try {
    const body = topicSchema.parse(req.body);
    const { data, error } = await supabase.from("topics").insert(body).select().single();
    if (error) throw new AppError(400, "Unable to create topic.");
    res.status(201).json({ topic: data, message: "Topic created successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/topics/:id", async (req, res, next) => {
  try {
    const body = topicSchema.partial().parse(req.body);
    const { data, error } = await supabase.from("topics").update(body).eq("id", req.params.id).select().maybeSingle();
    if (error || !data) throw new AppError(404, "Topic not found.");
    res.json({ topic: data, message: "Topic updated successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/topics/:id", async (req, res, next) => {
  try {
    const { error } = await supabase.from("topics").delete().eq("id", req.params.id);
    if (error) throw new AppError(409, "Topic could not be deleted because it is still in use.");
    res.json({ message: "Topic deleted successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/questions", async (req, res, next) => {
  try {
    const search = (req.query.search?.toString() || "").trim();
    const subjectId = req.query.subject_id?.toString();
    const topicId = req.query.topic_id?.toString();
    const difficulty = req.query.difficulty?.toString();
    const isActive = req.query.is_active ? booleanFromQuery.parse(req.query.is_active) : undefined;
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 10)));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("questions")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (search) query = query.ilike("question_text", `%${search}%`);
    if (subjectId) query = query.eq("subject_id", subjectId);
    if (topicId) query = query.eq("topic_id", topicId);
    if (difficulty) query = query.eq("difficulty", difficulty);
    if (typeof isActive === "boolean") query = query.eq("is_active", isActive);

    const { data, error, count } = await query;
    if (error) throw new AppError(500, "Unable to load questions.");

    res.json({
      questions: data || [],
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: count ? Math.ceil(count / pageSize) : 0
      }
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/questions/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase.from("questions").select("*").eq("id", req.params.id).maybeSingle();
    if (error || !data) throw new AppError(404, "Question not found.");
    res.json({ question: data });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/questions", async (req, res, next) => {
  try {
    const body = questionSchema.parse(req.body);
    const { data, error } = await supabase
      .from("questions")
      .insert({
        ...body,
        topic_id: body.topic_id || null,
        question_image_url: cleanNullableString(body.question_image_url),
        option_images: body.option_images || null,
        explanation: cleanNullableString(body.explanation),
        created_by: req.authUser!.id,
        exam_id: null,
        display_order: 1
      })
      .select()
      .single();
    if (error) throw new AppError(400, "Unable to create question.");
    res.status(201).json({ question: data, message: "Question created successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/imports/exam-json", async (req, res, next) => {
  try {
    const body = jsonImportSchema.parse(req.body);
    const normalizedSubjectName = body.subject.name.toLocaleLowerCase();
    const normalizedTopicNames = new Set(body.topics.map((topic) => topic.name.toLocaleLowerCase()));
    const invalidQuestionTopic = body.questions.find((question) => !normalizedTopicNames.has(question.topic.toLocaleLowerCase()));
    if (invalidQuestionTopic) {
      throw new AppError(400, `Question topic "${invalidQuestionTopic.topic}" is not listed in topics.`);
    }

    const { data: existingSubjects, error: subjectLookupError } = await supabase.from("subjects").select("id,name");
    if (subjectLookupError) throw new AppError(500, "Unable to check existing subjects.");
    let subject = (existingSubjects || []).find((item) => item.name.toLocaleLowerCase() === normalizedSubjectName);
    if (!subject) {
      const { data, error } = await supabase.from("subjects").insert(body.subject).select("id,name").single();
      if (error || !data) throw new AppError(400, "Unable to create the imported subject.");
      subject = data;
    }

    const { data: existingTopics, error: topicLookupError } = await supabase.from("topics").select("id,name").eq("subject_id", subject.id);
    if (topicLookupError) throw new AppError(500, "Unable to check existing topics.");
    const topicsByName = new Map((existingTopics || []).map((topic) => [topic.name.toLocaleLowerCase(), topic]));
    for (const topic of body.topics) {
      const key = topic.name.toLocaleLowerCase();
      if (topicsByName.has(key)) continue;
      const { data, error } = await supabase.from("topics").insert({ ...topic, subject_id: subject.id }).select("id,name").single();
      if (error || !data) throw new AppError(400, `Unable to create topic "${topic.name}".`);
      topicsByName.set(key, data);
    }

    const { data: exam, error: examError } = await supabase.from("exams").insert({
      ...body.exam,
      description: cleanNullableString(body.exam.description),
      instructions: cleanNullableString(body.exam.instructions),
      subject_id: subject.id,
      created_by: req.authUser!.id,
      is_published: body.exam.status === "published"
    }).select().single();
    if (examError || !exam) throw new AppError(400, "Unable to create the imported exam.");

    const questionRows = body.questions.map((question) => ({
      subject_id: subject!.id,
      topic_id: topicsByName.get(question.topic.toLocaleLowerCase())!.id,
      question_text: question.question_text,
      options: question.options,
      correct_answer: question.correct_answer,
      difficulty: question.difficulty,
      marks: question.marks,
      negative_marks: question.negative_marks,
      explanation: cleanNullableString(question.explanation),
      is_active: question.is_active,
      created_by: req.authUser!.id,
      exam_id: null,
      display_order: 1
    }));
    const { data: questions, error: questionError } = await supabase.from("questions").insert(questionRows).select("id");
    if (questionError || !questions?.length) throw new AppError(400, "Exam created, but its questions could not be imported.");

    const { error: linkError } = await supabase.from("exam_questions").insert(questions.map((question, index) => ({
      exam_id: exam.id,
      question_id: question.id,
      display_order: index + 1
    })));
    if (linkError) throw new AppError(400, "Questions were imported, but could not be attached to the exam.");
    if (exam.status === "published") await notifyExamPublished(exam);

    res.status(201).json({
      exam: await fetchExamPreview(exam.id),
      message: `Imported ${questions.length} question(s) into "${exam.title}".`
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/questions/:id", async (req, res, next) => {
  try {
    const body = questionSchema.partial().parse(req.body);
    const { data, error } = await supabase
      .from("questions")
      .update({
        ...body,
        ...(body.question_image_url !== undefined ? { question_image_url: cleanNullableString(body.question_image_url) } : {}),
        ...(body.explanation !== undefined ? { explanation: cleanNullableString(body.explanation) } : {})
      })
      .eq("id", req.params.id)
      .select()
      .maybeSingle();
    if (error || !data) throw new AppError(404, "Question not found.");
    res.json({ question: data, message: "Question updated successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/questions/:id", async (req, res, next) => {
  try {
    const { error } = await supabase.from("questions").delete().eq("id", req.params.id);
    if (error) throw new AppError(409, "Question could not be deleted because it is still in use.");
    res.json({ message: "Question deleted successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/exams", async (req, res, next) => {
  try {
    const search = (req.query.search?.toString() || "").trim();
    const status = req.query.status?.toString();
    const subjectId = req.query.subject_id?.toString();

    let query = supabase.from("exams").select("*").order("created_at", { ascending: false });
    if (search) query = query.ilike("title", `%${search}%`);
    if (status) query = query.eq("status", status);
    if (subjectId) query = query.eq("subject_id", subjectId);

    const { data: exams, error } = await query;
    if (error) throw new AppError(500, "Unable to load exams.");

    const counts = new Map<string, number>();
    for (const exam of exams || []) {
      counts.set(exam.id, await fetchExamQuestionCount(exam.id));
    }

    res.json({
      exams: (exams || []).map((exam) => ({
        ...exam,
        is_published: exam.status === "published",
        question_count: counts.get(exam.id) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/exams/:id", async (req, res, next) => {
  try {
    const exam = await fetchExamPreview(req.params.id);
    res.json({ exam });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/exams", async (req, res, next) => {
  try {
    const body = examSchema.parse(req.body);
    const payload = {
      ...body,
      description: cleanNullableString(body.description),
      subject_id: body.subject_id || null,
      start_date: cleanNullableString(body.start_date),
      end_date: cleanNullableString(body.end_date),
      created_by: req.authUser!.id,
      is_published: body.status === "published"
    };
    const { data, error } = await supabase.from("exams").insert(payload).select().single();
    if (error) throw new AppError(400, "Unable to create exam.");
    if (data.status === "published") await notifyExamPublished(data);
    res.status(201).json({ exam: data, message: "Exam created successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/exams/:id", async (req, res, next) => {
  try {
    const body = examUpdateSchema.parse(req.body);
    const payload = {
      ...body,
      ...(body.description !== undefined ? { description: cleanNullableString(body.description) } : {}),
      ...(body.subject_id !== undefined ? { subject_id: body.subject_id || null } : {}),
      ...(body.start_date !== undefined ? { start_date: cleanNullableString(body.start_date) } : {}),
      ...(body.end_date !== undefined ? { end_date: cleanNullableString(body.end_date) } : {}),
      ...(body.status !== undefined ? { is_published: body.status === "published" } : {})
    };
    const { data, error } = await supabase.from("exams").update(payload).eq("id", req.params.id).select().maybeSingle();
    if (error || !data) throw new AppError(404, "Exam not found.");
    if (body.status === "published") await notifyExamPublished(data);
    res.json({ exam: data, message: "Exam updated successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/exams/:id", async (req, res, next) => {
  try {
    const { error } = await supabase.from("exams").delete().eq("id", req.params.id);
    if (error) throw new AppError(409, "Exam could not be deleted.");
    res.json({ message: "Exam deleted successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/exams/:id/publish", async (req, res, next) => {
  try {
    const { count: questionCount, error: countError } = await supabase
      .from("exam_questions")
      .select("question_id,questions!inner(id)", { count: "exact", head: true })
      .eq("exam_id", req.params.id)
      .eq("questions.is_active", true);
    if (countError) throw new AppError(500, "Unable to validate exam questions.");
    if (!questionCount) throw new AppError(400, "Add at least one question before publishing an exam.");
    const { data, error } = await supabase
      .from("exams")
      .update({ status: "published", is_published: true })
      .eq("id", req.params.id)
      .select()
      .maybeSingle();
    if (error || !data) throw new AppError(404, "Exam not found.");
    await notifyExamPublished(data);
    res.json({ exam: data, message: "Exam published successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/exams/:id/unpublish", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("exams")
      .update({ status: "draft", is_published: false })
      .eq("id", req.params.id)
      .select()
      .maybeSingle();
    if (error || !data) throw new AppError(404, "Exam not found.");
    res.json({ exam: data, message: "Exam returned to draft." });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/exams/:id/duplicate", async (req, res, next) => {
  try {
    const original = await fetchExamPreview(req.params.id);
    const { data: createdExam, error: createError } = await supabase
      .from("exams")
      .insert({
        title: `${original.title} (Copy)`,
        description: original.description,
        subject_id: original.subject_id,
        duration_minutes: original.duration_minutes,
        total_marks: original.total_marks,
        passing_marks: original.passing_marks,
        negative_marking: original.negative_marking,
        start_date: null,
        end_date: null,
        status: "draft",
        is_published: false,
        shuffle_questions: original.shuffle_questions,
        shuffle_options: original.shuffle_options,
        allow_review: original.allow_review,
        proctoring_enabled: original.proctoring_enabled,
        webcam_required: original.webcam_required,
        camera_denied_action: original.camera_denied_action,
        fullscreen_required: original.fullscreen_required,
        max_tab_switches: original.max_tab_switches,
        attempt_limit: original.attempt_limit,
        instructions: original.instructions,
        is_active: original.is_active,
        created_by: req.authUser!.id
      })
      .select()
      .single();
    if (createError || !createdExam) throw new AppError(400, "Unable to duplicate exam.");

    const links = (original.questions || []).map((question: any, index: number) => ({
      exam_id: createdExam.id,
      question_id: question.id,
      display_order: index + 1
    }));
    if (links.length) {
      const { error: linkError } = await supabase.from("exam_questions").insert(links);
      if (linkError) throw new AppError(500, "Exam copy created, but question linking failed.");
    }

    res.status(201).json({ exam: await fetchExamPreview(createdExam.id), message: "Exam duplicated successfully." });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/exams/:id/questions", async (req, res, next) => {
  try {
    const body = examQuestionAttachSchema.parse(req.body);
    const currentCount = await fetchExamQuestionCount(req.params.id);
    const rows = body.question_ids.map((questionId, index) => ({
      exam_id: req.params.id,
      question_id: questionId,
      display_order: currentCount + index + 1
    }));
    const { error } = await supabase.from("exam_questions").insert(rows);
    if (error) throw new AppError(400, "Unable to attach question(s) to exam.");
    res.status(201).json({ exam: await fetchExamPreview(req.params.id), message: "Question(s) added to exam." });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/exams/:id/questions/:questionId", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("exam_questions")
      .delete()
      .eq("exam_id", req.params.id)
      .eq("question_id", req.params.questionId);
    if (error) throw new AppError(400, "Unable to remove question from exam.");

    const exam = await fetchExamPreview(req.params.id);
    const orderedIds = (exam.questions || []).map((question: any) => question.id);
    for (let index = 0; index < orderedIds.length; index += 1) {
      await supabase
        .from("exam_questions")
        .update({ display_order: index + 1 })
        .eq("exam_id", req.params.id)
        .eq("question_id", orderedIds[index]);
    }

    res.json({ exam: await fetchExamPreview(req.params.id), message: "Question removed from exam." });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/exams/:id/questions/reorder", async (req, res, next) => {
  try {
    const body = reorderSchema.parse(req.body);
    if (new Set(body.question_ids).size !== body.question_ids.length) {
      throw new AppError(400, "Question order contains duplicate IDs.");
    }
    const { error } = await supabase.rpc("reorder_exam_questions", {
      p_exam_id: req.params.id,
      p_question_ids: body.question_ids
    });
    if (error) throw new AppError(400, error.message || "Unable to reorder exam questions.");

    res.json({ exam: await fetchExamPreview(req.params.id), message: "Question order updated successfully." });
  } catch (error) {
    next(error);
  }
});
