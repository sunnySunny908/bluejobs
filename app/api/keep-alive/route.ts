import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// ✅ Next.js ko bolo ki is route ko cache mat karna
export const dynamic = 'force-dynamic'; 

export async function GET() {
  try {
    // Ek halka sa query chalao taaki DB wake up rahe
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ 
      success: true, 
      message: "DB is awake! 🟢", 
      time: new Date().toISOString() 
    });
  } catch (error: any) {
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}