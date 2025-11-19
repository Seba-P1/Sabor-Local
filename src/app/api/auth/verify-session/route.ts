
import {NextRequest, NextResponse} from 'next/server';

// DEPRECATED: This route was used for Firebase session management.
// Supabase handles sessions automatically via middleware.
// This file can be safely removed.
export async function POST(req: NextRequest) {
    console.warn("DEPRECATED API: /api/auth/verify-session is no longer used.");
     return NextResponse.json(
        { message: "This endpoint is deprecated and does not do anything." },
        { status: 410 } // 410 Gone
    );
}
