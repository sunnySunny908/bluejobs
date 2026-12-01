import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { sessionId } = await req.json();
    
    if (!sessionId) {
      return NextResponse.json({ error: "Session required." }, { status: 400 });
    }

    // Set expiration exactly 24 hours from right now
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    
    await prisma.appSession.update({
      where: { session_id: sessionId },
      data: { auction_expires_at: expiresAt }
    });

    return NextResponse.json({ success: true, expiresAt });
  } catch (error) {
    console.error("Auction Error:", error);
    return NextResponse.json({ error: "Failed to start auction." }, { status: 500 });
  }
}