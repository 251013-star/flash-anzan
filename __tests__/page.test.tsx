import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Home from "@/app/page";

jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: {} } }),
      signInAnonymously: jest.fn(),
    },
    from: () => ({
      select: () => ({
        order: () => ({
          limit: async () => ({
            data: [{ id: 1, count: 5, digits: 1, speed_ms: 1000, correct: true }],
          }),
        }),
      }),
      insert: async () => ({ error: null }),
    }),
  },
}));

async function renderHome() {
  render(<Home />);
  await screen.findByText(/5 numbers, 1 digit\(s\), 1000ms/);
}

test("shows the setup screen with a Start button", async () => {
  await renderHome();
  expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
});

test("shows the default settings", async () => {
  await renderHome();
  expect(screen.getByText(/Count: 5/)).toBeInTheDocument();
  expect(screen.getByText(/Digits: 1/)).toBeInTheDocument();
});

test("pressing Start hides the setup screen", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    json: async () => ({ numbers: [1, 2, 3] }),
  }) as jest.Mock;

  await renderHome();
  await userEvent.click(screen.getByRole("button", { name: "Start" }));

  expect(await screen.findByText("1")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
});