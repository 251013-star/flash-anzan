import { NextResponse } from "next/server";
import { clamp, generateNumbers } from "@/lib/anzan";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const count = clamp(Number(p.get("count")) || 5, 2, 15);
  const digits = clamp(Number(p.get("digits")) || 1, 1, 3);
  return NextResponse.json({ numbers: generateNumbers(count, digits) });
}