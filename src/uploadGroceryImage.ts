import { supabase } from "./supabase";

export async function uploadGroceryImage(file: File, itemName: string): Promise<string> {
  const img = new Image();
  const objectUrl = URL.createObjectURL(file);

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = objectUrl;
  });

  const maxSide = 900;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(objectUrl);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", 0.75)
  );
  if (!blob) throw new Error("WebP compression failed");

  const safeName = itemName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "item";
  const path = `${new Date().toISOString().slice(0, 10)}-${safeName}-${crypto.randomUUID().slice(0, 8)}.webp`;

  const { error } = await supabase.storage
    .from("item-images")
    .upload(path, blob, { contentType: "image/webp", cacheControl: "86400" });

  if (error) throw new Error(error.message);
  return supabase.storage.from("item-images").getPublicUrl(path).data.publicUrl;
}
