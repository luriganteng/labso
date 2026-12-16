import { z } from "zod";
import { getSession } from "@/lib/session";
import { saveSettings } from "@/lib/stats";

const Body = z
  .object({
    hintFrequency: z.enum(["sering", "secukupnya", "diminta"]),
    soundOn: z.boolean(),
    theme: z.enum(["system", "light", "dark"]),
  })
  .partial();

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Belum masuk" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  if (Object.keys(parsed.data).length) await saveSettings(session.user.id, parsed.data);
  return Response.json({ ok: true });
}
