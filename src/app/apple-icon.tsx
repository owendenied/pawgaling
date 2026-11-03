import { iconImage } from "@/lib/design/icon-image";

// The iPhone Home Screen icon. iOS rounds the corners itself, so the
// square fills the whole image.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return iconImage(size.width, "square");
}
