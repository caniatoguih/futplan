import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  context: { params: Promise<{}> }
) {
  await context.params;
  return NextResponse.json({ message: "OK" });
}
