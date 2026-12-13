
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";

import App from "./App";

describe("Call Sheet App", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("adds a scene successfully", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    fireEvent.change(screen.getByLabelText("Scene Number"), {
      target: { value: "01" },
    });

    fireEvent.change(screen.getByLabelText("Shooting Time"), {
      target: { value: "09:00" },
    });

    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Opening scene" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "+ Add Scene" })
    );

    expect(screen.getByText("Scene 01")).toBeInTheDocument();
    expect(screen.getByText("Opening scene")).toBeInTheDocument();
  });

  it("does not add an incomplete scene", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    fireEvent.click(
      screen.getByRole("button", { name: "+ Add Scene" })
    );

    expect(
      screen.getByText("Please fill all scene fields")
    ).toBeInTheDocument();

    expect(
      screen.getByText("No scenes added yet.")
    ).toBeInTheDocument();
  });

  it("sorts scenes by shooting time", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    const addScene = (number, time) => {
      fireEvent.change(screen.getByLabelText("Scene Number"), {
        target: { value: number },
      });

      fireEvent.change(screen.getByLabelText("Shooting Time"), {
        target: { value: time },
      });

      fireEvent.change(screen.getByLabelText("Description"), {
        target: { value: `Description ${number}` },
      });

      fireEvent.click(
        screen.getByRole("button", { name: "+ Add Scene" })
      );
    };

    addScene("02", "11:00");
    addScene("01", "09:00");

    const first = screen.getByText("Scene 01");
    const second = screen.getByText("Scene 02");

    expect(
      first.compareDocumentPosition(second) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("adds cast members and sorts them by call time", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Cast" })
    );

    const addCast = (name, character, time) => {
      fireEvent.change(screen.getByLabelText("Actor Name"), {
        target: { value: name },
      });

      fireEvent.change(screen.getByLabelText("Character"), {
        target: { value: character },
      });

      fireEvent.change(screen.getByLabelText("Call Time"), {
        target: { value: time },
      });

      fireEvent.click(
        screen.getByRole("button", { name: "+ Add Cast" })
      );
    };

    addCast("Actor Two", "Villain", "10:00");
    addCast("Actor One", "Hero", "08:00");

    const first = screen.getByText("Actor One");
    const second = screen.getByText("Actor Two");

    expect(
      first.compareDocumentPosition(second) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("saves scenes in localStorage and restores them after reopening", async () => {
    const { unmount } = render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    fireEvent.change(screen.getByLabelText("Scene Number"), {
      target: { value: "05" },
    });

    fireEvent.change(screen.getByLabelText("Shooting Time"), {
      target: { value: "12:00" },
    });

    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Final scene" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "+ Add Scene" })
    );

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem("scenes"))).toHaveLength(1);
    });

    unmount();

    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    expect(screen.getByText("Scene 05")).toBeInTheDocument();
    expect(screen.getByText("Final scene")).toBeInTheDocument();
  });

  it("previews scenes from pasted text", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    fireEvent.click(
      screen.getByText("Import Scenes from Text")
    );

    fireEvent.change(screen.getByLabelText("Paste scene list"), {
      target: {
        value:
          "Scene 1 - Hero enters the house - 09:00\nScene 2 - Hero meets villain - 10:30",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Preview Scenes" })
    );

    expect(screen.getByText("Scene 1")).toBeInTheDocument();
    expect(screen.getByText("Scene 2")).toBeInTheDocument();

    expect(
      screen.getByText("2 scenes ready to import.")
    ).toBeInTheDocument();
  });

  it("imports pasted scenes into the schedule", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Scene Schedule" })
    );

    fireEvent.click(
      screen.getByText("Import Scenes from Text")
    );

    fireEvent.change(screen.getByLabelText("Paste scene list"), {
      target: {
        value:
          "Scene 1 - Opening scene - 09:00\nScene 2 - Final scene - 14:00",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Preview Scenes" })
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Import All Scenes" })
    );

    expect(screen.getByText("Scene 1")).toBeInTheDocument();
    expect(screen.getByText("Scene 2")).toBeInTheDocument();
    expect(
      screen.getByText("2 scenes imported successfully!")
    ).toBeInTheDocument();
  });
});
