"use client";
import { useEffect, useState } from "react";
import { isCorrect, sum } from "@/lib/anzan";
import { supabase } from "@/lib/supabase";

type Phase = "setup" | "flash" | "answer" | "result";
type Row = { id: number; count: number; digits: number; speed_ms: number; correct: boolean };

export default function Home() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [count, setCount] = useState(5);
  const [digits, setDigits] = useState(1);
  const [speed, setSpeed] = useState(1000);
  const [numbers, setNumbers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [answer, setAnswer] = useState("");
  const [history, setHistory] = useState<Row[]>([]);

  async function loadHistory() {
    const { data } = await supabase.from("scores").select("*")
      .order("created_at", { ascending: false }).limit(10);
    setHistory(data ?? []);
  }

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) console.error("Sign-in error:", error.message);
      }
      loadHistory();
    })();
  }, []);

  // flash sequence: show number -> blank 150ms -> next number
  useEffect(() => {
    if (phase !== "flash") return;
    const t = setTimeout(() => {
      if (visible) setVisible(false);
      else if (index + 1 >= numbers.length) setPhase("answer");
      else { setIndex((i) => i + 1); setVisible(true); }
    }, visible ? speed : 150);
    return () => clearTimeout(t);
  }, [phase, index, visible, numbers, speed]);

  async function start() {
    const res = await fetch(`/api/problem?count=${count}&digits=${digits}`);
    const data = await res.json();
    setNumbers(data.numbers); setIndex(0); setVisible(true); setAnswer(""); setPhase("flash");
  }

  async function submit() {
    setPhase("result");
    const { error } = await supabase.from("scores").insert({
      count, digits, speed_ms: speed, correct: isCorrect(numbers, Number(answer)),
    });
    if (error) console.error("Insert error:", error.code, error.message);
    loadHistory();
  }

  return (
    <main style={{ maxWidth: 480, margin: "40px auto", textAlign: "center", fontFamily: "sans-serif" }}>
      <h1>Flash Anzan</h1>

      {phase === "setup" && (
        <div>
          <label>Count: {count}<input type="range" min={2} max={15} value={count} onChange={(e) => setCount(+e.target.value)} /></label><br />
          <label>Digits: {digits}<input type="range" min={1} max={3} value={digits} onChange={(e) => setDigits(+e.target.value)} /></label><br />
          <label>Speed: {speed}ms<input type="range" min={200} max={2000} step={100} value={speed} onChange={(e) => setSpeed(+e.target.value)} /></label><br />
          <button onClick={start}>Start</button>
        </div>
      )}

      {phase === "flash" && (
        <div style={{ fontSize: 120, height: 160 }}>{visible && numbers[index]}</div>
      )}

      {phase === "answer" && (
        <div>
          <p>What is the total?</p>
          <input type="number" value={answer} onChange={(e) => setAnswer(e.target.value)} autoFocus />
          <button onClick={submit} disabled={answer === ""}>Answer</button>
        </div>
      )}

      {phase === "result" && (
        <div>
          <h2>{isCorrect(numbers, Number(answer)) ? "Correct!" : "Wrong"}</h2>
          <p>Numbers: {numbers.join(" + ")} = {sum(numbers)}</p>
          <button onClick={() => setPhase("setup")}>Play again</button>
        </div>
      )}

      <h3>Your recent games</h3>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {history.map((r) => (
          <li key={r.id}>{r.correct ? "✅" : "❌"} {r.count} numbers, {r.digits} digit(s), {r.speed_ms}ms</li>
        ))}
      </ul>
    </main>
  );
}