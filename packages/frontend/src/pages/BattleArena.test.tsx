import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { capturePitch, openMicrophone } from "../audio/microphone";
import { playNote, playNotes } from "../audio/tones";
import { requestsSent, stubApi } from "../test/fakeApi";
import BattleArena from "./BattleArena";

// Browsers' audio APIs don't exist in jsdom: sound output and the microphone
// are replaced; the grading code that runs on their results is real.
vi.mock("../audio/tones", () => ({
  // The note "lasts" 10 ms so the test doesn't wait for it.
  playNote: vi.fn(() => 10),
  audioContext: vi.fn(),
  heardAt: vi.fn(() => 0),
  playClick: vi.fn(),
  playNotes: vi.fn(() => 10),
  scheduleClick: vi.fn(),
  stopClicks: vi.fn()
}));
vi.mock("../audio/microphone", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../audio/microphone")>()),
  openMicrophone: vi.fn(),
  capturePitch: vi.fn()
}));

const rhythmLevel = {
  challenge_id: 2,
  type: "RHYTHM",
  title: "Note Forest",
  description: "Keep four steady beats.",
  level_number: 2,
  difficulty: 1,
  unlock_level: 2,
  xp_reward: 100,
  round_count: 6,
  is_boss: false,
  config: {
    beat_pattern: [0, 1000, 2000, 3000],
    tempo_bpm: 60,
    timing_window_ms: 200
  }
};

const pitchLevel = {
  ...rhythmLevel,
  challenge_id: 1,
  type: "PITCH",
  title: "Warm-Up Meadow",
  description: "Match C4.",
  level_number: 1,
  unlock_level: 1,
  config: { target_notes: ["C4"], tolerance_cents: 50, hold_time_ms: 800 }
};

const battle = {
  battle_id: 42,
  status: "ACTIVE",
  outcome: null,
  level_number: 2,
  challenge_type: "RHYTHM",
  round_limit: 6,
  enemy: {
    enemy_id: 1,
    name: "Off-Key Goblin",
    max_health: 60,
    attack_power: 8,
    sprite_url: null
  },
  player_health: 100,
  player_max_health: 100,
  enemy_health: 60,
  score: 0,
  accuracy: 0,
  turns: 0
};

const pitchBattle = {
  ...battle,
  battle_id: 7,
  level_number: 1,
  challenge_type: "PITCH"
};

function renderBattle(levelNumber: number) {
  render(
    <MemoryRouter initialEntries={[`/battle/${levelNumber}`]}>
      <Routes>
        <Route path="/battle/:levelNumber" element={<BattleArena />} />
      </Routes>
    </MemoryRouter>
  );
}

function health(label: string) {
  return screen.getByRole("progressbar", { name: `${label} health` });
}

describe("Battle arena", () => {
  it("loads a level and starts its battle", async () => {
    const fetchMock = stubApi({
      "GET /api/levels/2": { status: 200, body: rhythmLevel },
      "GET /api/battles/current": { status: 200, body: { battle: null } },
      "POST /api/battles": { status: 201, body: { battle } },
      "GET /api/characters/me": {
        status: 200,
        body: {
          character: { level: 1, xp: 0, avatar: "coral", title: "newcomer" }
        }
      },
      "GET /api/auth/me": {
        status: 200,
        body: { user: { id: "u1", role: "STUDENT", displayName: "Nova K." } }
      }
    });
    const user = userEvent.setup();
    renderBattle(2);

    expect(
      await screen.findByRole("heading", { name: "Note Forest" })
    ).toBeInTheDocument();
    expect(screen.getByText("6 rounds")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start battle" }));

    expect(
      await screen.findByRole("progressbar", { name: "You health" })
    ).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByRole("heading", { name: "60 BPM" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Hear the rhythm" })
    ).toBeInTheDocument();
    expect(requestsSent(fetchMock)).toEqual([
      "GET /api/characters/me",
      "GET /api/levels/2",
      "GET /api/battles/current",
      "GET /api/auth/me",
      "POST /api/battles"
    ]);
    // The shared top bar shows the student's tabs and level.
    expect(
      screen.getByRole("navigation", { name: "Student" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Account menu for Nova K." })
    ).toBeInTheDocument();
  });

  it("restores a paused battle with its round and health, then resumes it", async () => {
    const paused = {
      ...battle,
      status: "PAUSED",
      turns: 3,
      player_health: 80,
      enemy_health: 30
    };
    const fetchMock = stubApi({
      "GET /api/levels/2": { status: 200, body: rhythmLevel },
      "GET /api/battles/current": { status: 200, body: { battle: paused } },
      "POST /api/battles/42/resume": {
        status: 200,
        body: { battle: { ...paused, status: "ACTIVE" } }
      }
    });
    const user = userEvent.setup();
    renderBattle(2);

    expect(
      await screen.findByRole("heading", { name: "Battle paused" })
    ).toBeInTheDocument();
    expect(screen.getByText("Round 4 of 6 is saved.")).toBeInTheDocument();
    expect(health("You")).toHaveAttribute("aria-valuenow", "80");
    expect(health("Off-Beat Werewolf")).toHaveAttribute("aria-valuenow", "30");

    await user.click(screen.getByRole("button", { name: "Resume" }));

    expect(
      await screen.findByRole("heading", { name: "60 BPM" })
    ).toBeInTheDocument();
    expect(health("You")).toHaveAttribute("aria-valuenow", "80");
    expect(health("Off-Beat Werewolf")).toHaveAttribute("aria-valuenow", "30");
    expect(requestsSent(fetchMock)).not.toContain("POST /api/battles");
  });

  it("warns before replacing an unfinished battle in another world", async () => {
    stubApi({
      "GET /api/levels/2": { status: 200, body: rhythmLevel },
      "GET /api/battles/current": {
        status: 200,
        body: { battle: { ...pitchBattle, status: "PAUSED" } }
      }
    });
    renderBattle(2);

    expect(
      await screen.findByText(/unfinished battle in World 1/)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go back to it" })).toHaveAttribute(
      "href",
      "/battle/1"
    );
  });

  it("plays the reference note and retries silence without using the round", async () => {
    const fetchMock = stubApi({
      "GET /api/levels/1": { status: 200, body: pitchLevel },
      "GET /api/battles/current": {
        status: 200,
        body: { battle: pitchBattle }
      },
      "POST /api/battles/7/turns": {
        status: 200,
        body: {
          battle: { ...pitchBattle, turns: 1, enemy_health: 50 },
          turn: { player_damage: 0, enemy_damage: 10 },
          outcome: "ONGOING",
          level_result: null
        }
      }
    });
    vi.mocked(openMicrophone).mockResolvedValue({
      read: vi.fn(),
      close: vi.fn(async () => {})
    });
    const user = userEvent.setup();
    renderBattle(1);

    await user.click(
      await screen.findByRole("button", { name: "Hear the note" })
    );
    expect(playNote).toHaveBeenCalledWith("C4", 1500);

    vi.mocked(capturePitch).mockResolvedValueOnce({
      verdicts: [{ status: "silent" }],
      noisy: true
    });
    const check = screen.getByRole("button", { name: "Check my note" });
    await waitFor(() => expect(check).toBeEnabled());
    await user.click(check);
    expect(
      await screen.findByText(/didn't hear a clear note.*quieter spot/)
    ).toBeInTheDocument();
    expect(requestsSent(fetchMock)).not.toContain("POST /api/battles/7/turns");

    // C5 is the right note one octave up, which counts.
    vi.mocked(capturePitch).mockResolvedValueOnce({
      verdicts: [{ status: "heard", frequency: 523.25, voicedMs: 2000 }],
      noisy: false
    });
    await user.click(screen.getByRole("button", { name: "Check my note" }));
    expect(await screen.findByText("Scoring…")).toBeInTheDocument();
    expect(
      await screen.findByText(
        /Heard C5 .* on pitch \(another octave counts too\)/,
        {},
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    const turnCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === "/api/battles/7/turns"
    );
    expect(JSON.parse(String(turnCall?.[1]?.body)).accuracy).toBeGreaterThan(
      99
    );
    expect(capturePitch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        countdownSeconds: 3,
        segmentsMs: [3000],
        minVoicedMs: 800
      })
    );
  });

  it("plays a note sequence and grades each note in order", async () => {
    const sequenceLevel = {
      ...pitchLevel,
      level_number: 3,
      is_boss: true,
      round_count: 10,
      config: {
        target_notes: ["C4", "E4"],
        tolerance_cents: 40,
        hold_time_ms: 500,
        sequence_length: 2
      }
    };
    const sequenceBattle = { ...pitchBattle, level_number: 3, round_limit: 10 };
    const fetchMock = stubApi({
      "GET /api/levels/3": { status: 200, body: sequenceLevel },
      "GET /api/battles/current": {
        status: 200,
        body: { battle: sequenceBattle }
      },
      "POST /api/battles/7/turns": {
        status: 200,
        body: {
          battle: { ...sequenceBattle, turns: 1 },
          turn: { player_damage: 0, enemy_damage: 5 },
          outcome: "ONGOING",
          level_result: null
        }
      }
    });
    vi.mocked(openMicrophone).mockResolvedValue({
      read: vi.fn(),
      close: vi.fn(async () => {})
    });
    const user = userEvent.setup();
    renderBattle(3);

    const notes = await screen.findByRole("list", { name: "Notes to sing" });
    const shown = Array.from(notes.querySelectorAll("li")).map(
      (item) => item.textContent
    );
    expect([...shown].sort()).toEqual(["C4", "E4"]);

    await user.click(screen.getByRole("button", { name: "Hear the notes" }));
    expect(playNotes).toHaveBeenCalledWith(shown, 700);

    // First note sung on pitch (any octave), second note missed.
    const first = shown[0] === "C4" ? 261.63 : 329.63;
    vi.mocked(capturePitch).mockResolvedValueOnce({
      verdicts: [
        { status: "heard", frequency: first * 2, voicedMs: 900 },
        { status: "silent" }
      ],
      noisy: false
    });
    const sing = screen.getByRole("button", { name: "Sing the notes" });
    await waitFor(() => expect(sing).toBeEnabled());
    await user.click(sing);

    expect(
      await screen.findByText(
        `${shown[0]} on pitch · ${shown[1]} missed`,
        {},
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Keep going!")).toBeInTheDocument();
    const turnCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === "/api/battles/7/turns"
    );
    const sent = JSON.parse(String(turnCall?.[1]?.body)).accuracy;
    expect(sent).toBeGreaterThan(49);
    expect(sent).toBeLessThan(51);
    expect(capturePitch).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ segmentsMs: [1500, 1500], minVoicedMs: 500 })
    );
  });

  it("plays the finishing blow, then shows the summary, XP and level-up", async () => {
    const lastRound = { ...pitchBattle, turns: 5, enemy_health: 8 };
    const fetchMock = stubApi({
      "GET /api/levels/1": { status: 200, body: pitchLevel },
      "GET /api/battles/current": { status: 200, body: { battle: lastRound } },
      "POST /api/battles": {
        status: 201,
        body: { battle: { ...pitchBattle, battle_id: 8, level_number: 2 } }
      },
      "POST /api/battles/7/turns": {
        status: 200,
        body: {
          battle: {
            ...lastRound,
            status: "COMPLETED",
            outcome: "WON",
            turns: 6,
            enemy_health: 0,
            accuracy: 88,
            score: 530
          },
          turn: { player_damage: 8, enemy_damage: 0 },
          outcome: "WON",
          level_result: {
            passed: true,
            first_clear: true,
            xp_gained: 100,
            xp: 100,
            level: 2,
            newly_unlocked: [2]
          }
        }
      }
    });
    vi.mocked(openMicrophone).mockResolvedValue({
      read: vi.fn(),
      close: vi.fn(async () => {})
    });
    vi.mocked(capturePitch).mockResolvedValueOnce({
      verdicts: [{ status: "heard", frequency: 261.63, voicedMs: 2000 }],
      noisy: false
    });
    const user = userEvent.setup();
    renderBattle(1);

    await user.click(
      await screen.findByRole("button", { name: "Check my note" })
    );
    expect(
      await screen.findByText(
        "Off-Key Toad is defeated!",
        {},
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
    expect(
      await screen.findByRole(
        "heading",
        { name: "You defeated the Off-Key Toad!" },
        { timeout: 4000 }
      )
    ).toBeInTheDocument();
    expect(screen.getByText("+100 XP")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Next world/ })
    ).toBeInTheDocument();

    const levelUp = screen.getByRole("dialog", { name: "You reached level 2" });
    expect(levelUp).toHaveTextContent("Frog Knight");
    expect(levelUp).toHaveTextContent("Note Finder");
    await user.click(screen.getByRole("button", { name: "Keep playing" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // "Next world" starts the World 2 battle right away.
    await user.click(screen.getByRole("button", { name: /Next world/ }));
    const start = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input) === "/api/battles" && init?.method === "POST"
    );
    expect(JSON.parse(String(start?.[1]?.body))).toEqual({ levelNumber: 2 });
  });
});
