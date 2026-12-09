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
}

export interface ClassroomReportResponse {
  classroom: { class_id: number; name: string };
  report: {
    average_score: number;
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
  total_score: number;
  average_accuracy: number;
  is_me: boolean;
}

export interface GlobalLeaderboardRow {
  rank: number;
  class_id: number;
  name: string;
  average_score: number;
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
