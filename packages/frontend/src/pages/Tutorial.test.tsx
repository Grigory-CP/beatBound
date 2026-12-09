import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { openMicrophone } from "../audio/microphone";
import { playNote } from "../audio/tones";
import { stubApi } from "../test/fakeApi";
import Tutorial from "./Tutorial";

vi.mock("../audio/tones", () => ({ playNote: vi.fn(() => 50) }));
vi.mock("../audio/microphone", () => ({ openMicrophone: vi.fn() }));

function renderTutorial() {
  render(
    <MemoryRouter initialEntries={["/tutorial"]}>
      <Routes>
        <Route path="/tutorial" element={<Tutorial />} />
        <Route path="/battle/:levelNumber" element={<h1>Battle page</h1>} />
        <Route path="/home" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("First-signup tutorial", () => {
  it("walks through the sound check and jumps into the first battle", async () => {
    stubApi({
      "GET /api/classrooms/mine": {
        status: 200,
        body: {
          classroom: {
            class_id: 5,
            name: "Choir",
            teacher_name: "Ms. Lee",
            parent_link_code: "ABCD2345"
          }
        }
      }
    });
    const close = vi.fn(async () => {});
    vi.mocked(openMicrophone).mockResolvedValue({
      read: () => ({ rms: 0.2, frequency: null, clarity: 0 }),
      close
    });
    const user = userEvent.setup();
    renderTutorial();

    expect(
      screen.getByRole("heading", { name: "Welcome to beatBound!" })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Let's go" }));

    await user.click(screen.getByRole("button", { name: "Play a test note" }));
    expect(playNote).toHaveBeenCalledWith("C4", 1200);
    expect(screen.getByRole("button", { name: "Playing…" })).toBeDisabled();
    expect(
      await screen.findByRole("button", { name: "Play a test note" })
    ).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Allow microphone" }));
    expect(await screen.findByText(/We can hear you/)).toBeInTheDocument();
    expect(close).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByRole("heading", { name: "How battles work" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("heading", { name: "Bring a parent along" })
    ).toBeInTheDocument();
    expect(await screen.findByLabelText("Parent code")).toHaveTextContent(
      "ABCD2345"
    );
    await user.click(screen.getByRole("button", { name: /Jump into battle/ }));
    expect(
      screen.getByRole("heading", { name: "Battle page" })
    ).toBeInTheDocument();
  });

  it("explains how to unblock a denied microphone", async () => {
    vi.mocked(openMicrophone).mockRejectedValue(
      new DOMException("denied", "NotAllowedError")
    );
    const user = userEvent.setup();
    renderTutorial();

    await user.click(screen.getByRole("button", { name: "Let's go" }));
    await user.click(screen.getByRole("button", { name: "Allow microphone" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The microphone is blocked"
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeEnabled();
  });

  it("can be skipped", async () => {
    const user = userEvent.setup();
    renderTutorial();
    await user.click(screen.getByRole("link", { name: "Skip tutorial" }));
    expect(
      screen.getByRole("heading", { name: "Dashboard" })
    ).toBeInTheDocument();
  });
});
