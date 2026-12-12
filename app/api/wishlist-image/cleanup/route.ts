import { exchangeIds } from "../../../exchange-id";
import { cleanExpiredWishlistImages } from "../../../wishlist-image-storage";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }
  try {
    const results = await Promise.allSettled(exchangeIds.map(cleanExpiredWishlistImages));
    let removed = 0;
    for (const result of results) {
      if (result.status === "rejected") throw result.reason;
      removed += result.value;
    }
    return Response.json({ removed });
  } catch (error) {
    console.error("Wishlist photo cleanup failed.", error instanceof Error ? error.name : "Unknown error");
    return new Response(null, { status: 503 });
  }
}
