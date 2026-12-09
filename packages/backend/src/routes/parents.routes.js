import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../errors.js";
import {
  getChildReport,
  getChildSettings,
  INVALID_CODE_MESSAGE,
  linkChild,
  listChildren,
  unlinkChild,
  updateChildSettings
} from "../services/parents.service.js";

const router = Router();
router.use(requireAuth, requireRole("PARENT"));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LINK_CODE = /^[A-Z0-9]{8}$/;
// Game sound is always on: beatBound depends on reference notes and the
// metronome, so parents cannot turn it off (decided Dec 8, 2026).
const BOOLEAN_SETTINGS = ["random_rewards_enabled"];

function parseStudentId(value) {
  if (typeof value !== "string" || !UUID.test(value)) {
    throw new AppError(400, "invalid_id");
  }
  return value.toLowerCase();
}

// Picks the known settings from the body. Unknown keys are ignored, but at
// least one known key is required and every known key must be valid.
function parseSettings(body) {
  const fields = {};
  for (const key of BOOLEAN_SETTINGS) {
    if (key in body) {
      if (typeof body[key] !== "boolean") {
        throw new AppError(400, "invalid_fields", `${key} must be a boolean`);
      }
      fields[key] = body[key];
    }
  }
  if ("daily_time_limit_min" in body) {
    const limit = body.daily_time_limit_min;
    if (
      limit !== null &&
      !(Number.isInteger(limit) && limit >= 1 && limit <= 1440)
    ) {
      throw new AppError(
        400,
        "invalid_fields",
        "daily_time_limit_min must be an integer from 1 to 1440, or null"
      );
    }
    fields.daily_time_limit_min = limit;
  }
  if (Object.keys(fields).length === 0) {
    throw new AppError(400, "invalid_fields", "No settings to update");
  }
  return fields;
}

router.post("/link", async (req, res, next) => {
  try {
    const raw = req.body?.code;
    const code = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    if (!LINK_CODE.test(code)) {
      throw new AppError(400, "invalid_code", INVALID_CODE_MESSAGE);
    }
    const child = await linkChild(req.user.id, code);
    res.json({ child });
  } catch (err) {
    next(err);
  }
});

router.get("/children", async (req, res, next) => {
  try {
    res.json({ children: await listChildren(req.user.id) });
  } catch (err) {
    next(err);
  }
});

router.delete("/children/:id", async (req, res, next) => {
  try {
    const studentId = parseStudentId(req.params.id);
    res.json(await unlinkChild(req.user.id, studentId));
  } catch (err) {
    next(err);
  }
});

router.get("/children/:id/report", async (req, res, next) => {
  try {
    const studentId = parseStudentId(req.params.id);
    res.json(await getChildReport(req.user.id, studentId));
  } catch (err) {
    next(err);
  }
});

router.get("/children/:id/settings", async (req, res, next) => {
  try {
    const studentId = parseStudentId(req.params.id);
    res.json({ settings: await getChildSettings(req.user.id, studentId) });
  } catch (err) {
    next(err);
  }
});

router.patch("/settings", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const studentId = parseStudentId(body.student_id);
    const fields = parseSettings(body);
    res.json({
      settings: await updateChildSettings(req.user.id, studentId, fields)
    });
  } catch (err) {
    next(err);
  }
});

export default router;
