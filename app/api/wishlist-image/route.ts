import { requestExchange, RosterError } from "../../roster-storage";
import { readWishlistImage, stageWishlistImage } from "../../wishlist-image-storage";
import { isWishlistImageId } from "../../wishlist-images";

function imageError(error: unknown) {
  if (error instanceof RosterError) return Response.json({ error: error.message }, { status: error.status });
  console.error("Wishlist photo request failed.", error instanceof Error ? error.name : "Unknown error");
  return Response.json({ error: "Wishlist photos are unavailable. Try again." }, { status: 503 });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    return imageError(new RosterError("Send a single photo to upload.", 415));
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return imageError(new RosterError("The photo upload couldn’t be read."));
  }
  const guestId = form.get("guestId");
  const file = form.get("photo");
  if (typeof guestId !== "string" || !guestId.trim() || !(file instanceof File) || form.getAll("photo").length !== 1) {
    return imageError(new RosterError("Choose a guest and one photo."));
  }
  try {
    return Response.json({ imageId: await stageWishlistImage(requestExchange(request), guestId, file) });
  } catch (error) {
    return imageError(error);
  }
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const guestId = query.get("guestId");
  const imageId = query.get("imageId");
  if (!guestId || !isWishlistImageId(imageId)) return new Response(null, { status: 404 });
  try {
    const image = await readWishlistImage(requestExchange(request), guestId, imageId);
    if (!image) return new Response(null, { status: 404 });
    return new Response(image.stream, {
      headers: {
        "Cache-Control": "private, max-age=300",
        "Content-Type": image.contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return imageError(error);
  }
}
