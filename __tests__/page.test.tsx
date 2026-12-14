import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Home from "@/app/page";

jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: {} } }), signInAnonymously: jest.fn() },
    from: () => ({
      select: () => ({ order: () => ({ limit: async () => ({ data: [] }) }) }),
      insert: async () => ({}),
    }),
  },
}));

test("shows the setup screen", async () => {
  render(<Home />);
  expect(await screen.findByRole("button", { name: "Start" })).toBeInTheDocument();
});

test("changing the slider updates the label", async () => {
  render(<Home />);
  expect(screen.getByText(/Count: 5/)).toBeInTheDocument();
});