import { iconImage } from "@/lib/design/icon-image";

/*
 * The installed app's icons, listed in the web app manifest. Android
 * needs PNGs at 192 and 512 pixels, plus a "maskable" one it can cut into
 * its own shape (a circle, a squircle). The names end in .png so the
 * proxy skips them like any other image.
 */
const ICONS = {
  "icon-192.png": { size: 192, shape: "rounded" },
  "icon-512.png": { size: 512, shape: "rounded" },
  "maskable-512.png": { size: 512, shape: "square" },
} as const;

type IconName = keyof typeof ICONS;

export const dynamicParams = false;

export function generateStaticParams(): { name: IconName }[] {
  return (Object.keys(ICONS) as IconName[]).map((name) => ({ name }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/app-icons/[name]">,
) {
  const { name } = await params;
  if (!Object.hasOwn(ICONS, name)) return new Response(null, { status: 404 });
  const icon = ICONS[name as IconName];
  return iconImage(icon.size, icon.shape);
}
