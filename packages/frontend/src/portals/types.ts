export interface ChildSummary {
  user_id: string;
  display_name: string;
  level: number;
  xp: number;
}

export interface LevelProgress {
  level_number: number;
  title: string;
  type: "PITCH" | "RHYTHM";
  best_score: number;
  best_accuracy: number;
  attempts: number;
  completed: boolean;
  last_played_at: string | null;
}

export interface StudentReportResponse {
  student?: {
    user_id: string;
    display_name: string;
    level: number;
    xp: number;
  };
  report: {
    total_score: number;
    battles_played: number;
    battles_won: number;
    average_accuracy: number;
  };
  levels: LevelProgress[];
  struggling: LevelProgress[];
}

export interface GameSettings {
  student_id: string;
  random_rewards_enabled: boolean;
  daily_time_limit_min: number | null;
  updated_at: string | null;
}

export interface Classroom {
  class_id: number;
  name: string;
  class_code: string;
  is_active: boolean;
  /** When it was archived (null while active); deleted 30 days later. */
  archived_at?: string | null;
  created_at?: string;
}

export interface RosterStudent {
  user_id: string;
  username: string;
  display_name: string;
  level: number;
  xp: number;
  total_score: number;
  battles_played: number;
  battles_won: number;
  average_accuracy: number;
  /** Teacher stats from the classroom report (Dec 9, 2026). */
  current_world?: { level_number: number; title: string } | null;
  worlds_cleared?: number;
  last_played_at?: string | null;
  minutes_this_week?: number;
  pitch_accuracy?: number | null;
  rhythm_accuracy?: number | null;
  current_world_attempts?: number;
  needs_help?: boolean;
}

export interface ClassroomReportResponse {
  classroom: { class_id: number; name: string };
  report: {
    /** Average of each student's total points (sum of best battle scores). */
    average_score: number;
    average_xp?: number;
    average_accuracy: number;
    total_battles_won: number;
    updated_at: string | null;
  };
  student_count: number;
  students: RosterStudent[];
}

export interface ClassroomLeaderboardRow {
  /** Chosen avatar and title ids (game/cosmetics.ts). */
  avatar?: string;
  title?: string;
  rank: number;
  user_id: string;
  display_name: string;
  level: number;
  /** Leaderboards rank by XP (100 per world cleared the first time). */
  xp: number;
  /** Sum of each world's best battle score; kept for reports. */
  total_score: number;
  average_accuracy: number;
  is_me: boolean;
}

export interface GlobalLeaderboardRow {
  rank: number;
  class_id: number;
  name: string;
  student_count: number;
  /** Average XP of the classroom's students; classrooms rank by it. */
  average_xp: number;
  average_accuracy: number;
  total_battles_won: number;
}

export interface ClassroomChallengeStat {
  level_number: number;
  title: string;
  type: "PITCH" | "RHYTHM";
  attempts: number;
  students_attempted: number;
  pass_rate: number;
  average_best_accuracy: number;
}
