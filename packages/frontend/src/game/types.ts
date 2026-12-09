export type ChallengeType = "PITCH" | "RHYTHM";

export interface CharacterProgress {
  level: number;
  xp: number;
  /** Chosen avatar and title ids (game/cosmetics.ts). */
  avatar?: string;
  title?: string;
}

export interface QuestLevel {
  challenge_id: number;
  type: ChallengeType;
  title: string;
  description: string;
  level_number: number;
  difficulty: number;
  unlock_level: number;
  xp_reward: number;
  round_count: number;
  is_boss: boolean;
  unlocked: boolean;
  completed: boolean;
  best_score: number;
  best_accuracy: number;
  attempts: number;
}

export interface LevelsResponse {
  levels: QuestLevel[];
  character: CharacterProgress;
}

export interface PitchConfig {
  /** The note pool; each round draws from it. */
  target_notes: string[];
  tolerance_cents: number;
  hold_time_ms: number;
  /** Notes sung per round (1 = one held note); absent before the migration. */
  sequence_length?: number;
}

export interface RhythmConfig {
  /** Tap offsets in ms at tempo_bpm; other tempos scale them. */
  beat_pattern: number[];
  tempo_bpm: number;
  timing_window_ms: number;
  /** Tempos the rounds rotate through; absent or null = tempo_bpm only. */
  tempo_options?: number[] | null;
  /** Patterns (ms at tempo_bpm) the rounds rotate through; absent = beat_pattern. */
  pattern_options?: number[][] | null;
}

export interface LevelDetail extends Omit<
  QuestLevel,
  "unlocked" | "completed" | "best_score" | "best_accuracy" | "attempts"
> {
  config: PitchConfig | RhythmConfig;
}

export interface Battle {
  battle_id: number;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ABANDONED";
  outcome: "WON" | "LOST" | null;
  level_number: number;
  challenge_type: ChallengeType;
  round_limit: number;
  enemy: {
    enemy_id: number;
    name: string;
    max_health: number;
    attack_power: number;
    sprite_url: string | null;
  };
  player_health: number;
  player_max_health: number;
  enemy_health: number;
  score: number;
  accuracy: number;
  turns: number;
}

export interface TurnResult {
  battle: Battle;
  turn: { player_damage: number; enemy_damage: number };
  outcome: "ONGOING" | "WON" | "LOST";
  level_result: null | {
    passed: boolean;
    first_clear: boolean;
    xp_gained: number;
    xp: number;
    level: number;
    newly_unlocked: number[];
  };
}
