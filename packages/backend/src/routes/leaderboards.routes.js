import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../errors.js";
import {
  getClassroomLeaderboard,
  getGlobalLeaderboard
} from "../services/leaderboards.service.js";

const router = Router();
router.use(requireAuth);

function parsePositiveInt(value) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number <= 0) {
    throw new AppError(400, "invalid_id");
  }
  return number;
}

router.get("/global", async (req, res, next) => {
  try {
    res.json({ leaderboard: await getGlobalLeaderboard() });
  } catch (err) {
    next(err);
  }
});

router.get(
  "/classroom/:id",
  requireRole("TEACHER", "STUDENT"),
  async (req, res, next) => {
    try {
      const classId = parsePositiveInt(req.params.id);
      res.json({
        leaderboard: await getClassroomLeaderboard(req.user, classId)
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
