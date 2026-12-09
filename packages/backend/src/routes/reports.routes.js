import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../errors.js";
import {
  getClassroomChallengeStats,
  getClassroomReport,
  getMyReport,
  getStudentReportForTeacher
} from "../services/reports.service.js";

const router = Router();
router.use(requireAuth);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parsePositiveInt(value) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number <= 0) {
    throw new AppError(400, "invalid_id");
  }
  return number;
}

// Student ids are Supabase Auth user ids (UUIDs), not integers.
function parseStudentId(value) {
  if (!UUID.test(value)) throw new AppError(400, "invalid_id");
  return value.toLowerCase();
}

router.get("/me", requireRole("STUDENT"), async (req, res, next) => {
  try {
    res.json(await getMyReport(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.get("/students/:id", requireRole("TEACHER"), async (req, res, next) => {
  try {
    const studentId = parseStudentId(req.params.id);
    res.json(await getStudentReportForTeacher(req.user.id, studentId));
  } catch (err) {
    next(err);
  }
});

router.get(
  "/classrooms/:id/challenges",
  requireRole("TEACHER"),
  async (req, res, next) => {
    try {
      const classId = parsePositiveInt(req.params.id);
      res.json(await getClassroomChallengeStats(req.user.id, classId));
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  "/classrooms/:id",
  requireRole("TEACHER"),
  async (req, res, next) => {
    try {
      const classId = parsePositiveInt(req.params.id);
      res.json(await getClassroomReport(req.user.id, classId));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
