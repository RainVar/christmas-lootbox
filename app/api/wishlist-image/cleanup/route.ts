import { cleanExpiredWishlistImages } from "../../../wishlist-image-storage";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }
  try {
    return Response.json({ removed: await cleanExpiredWishlistImages() });
  } catch (error) {
    console.error("Wishlist photo cleanup failed.", error instanceof Error ? error.name : "Unknown error");
    return new Response(null, { status: 503 });
  }
}
