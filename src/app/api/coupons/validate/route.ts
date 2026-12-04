import { NextResponse } from "next/server";
import { z } from "zod";
import { validateCouponServer } from "@/lib/coupons-service";
import { checkRateLimit, getClientIp } from "@/lib/security";

const bodySchema = z.object({
  code: z.string().max(40),
  planSlug: z.enum(["start-nutri", "lc30", "lc60"]),
});

export async function POST(request: Request) {
  const rl = checkRateLimit("coupon", getClientIp(request), 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { valid: false, reason: "rate_limited" },
      { status: 429 }
    );
  }
  try {
    const json = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, reason: "invalid_payload" },
        { status: 400 }
      );
    }

    const result = await validateCouponServer(
      parsed.data.code,
      parsed.data.planSlug
    );
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { valid: false, reason: "server_error" },
      { status: 500 }
    );
  }
}
