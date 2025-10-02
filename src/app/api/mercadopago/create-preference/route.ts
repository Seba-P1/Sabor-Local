import { NextRequest, NextResponse } from 'next/server';

// This API route is deprecated and should not be used.
// The new, secure logic resides in /api/orders/create/route.ts
// This file is kept temporarily to avoid breaking changes if the old path is still called.
export async function POST(req: NextRequest) {
  console.warn("DEPRECATED API: /api/mercadopago/create-preference is no longer supported. Please use /api/orders/create.");
  return NextResponse.json(
    { 
      message: "This endpoint is deprecated. Please use the new /api/orders/create endpoint.",
      error: "Endpoint not supported" 
    }, 
    { status: 410 } // 410 Gone
  );
}
