"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createPasswordResetToken, hashPassword, requireAdminSession } from "@/lib/auth";
import { sendAdminInviteEmail } from "@/lib/email";

const inviteSchema = z.object({ email: z.string().trim().toLowerCase().email("Ógilt netfang") });

export type InviteAdminState = { status: "idle" | "error" | "success"; message?: string };

export async function inviteAdmin(_prevState: InviteAdminState, formData: FormData): Promise<InviteAdminState> {
  await requireAdminSession();

  const parsed = inviteSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Ógilt netfang." };
  }
  const { email } = parsed.data;

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    return { status: "error", message: "Þetta netfang hefur þegar aðgang." };
  }

  // Óvirkt, handahófskennt lykilorð þar til viðkomandi velur sitt eigið í
  // boðspóstinum — kemur í veg fyrir að stjórnandi þurfi að finna upp og
  // deila lykilorði fyrir hönd annars.
  const placeholderHash = await hashPassword(randomBytes(32).toString("hex"));
  const admin = await prisma.adminUser.create({ data: { email, passwordHash: placeholderHash } });

  const token = await createPasswordResetToken(admin.id);
  await sendAdminInviteEmail(email, token);

  revalidatePath("/admin/stjornendur");
  return { status: "success", message: `Boð sent á ${email}.` };
}

export async function removeAdmin(adminId: string) {
  const session = await requireAdminSession();
  if (session.adminId === adminId) return;

  const total = await prisma.adminUser.count();
  if (total <= 1) return;

  await prisma.adminUser.delete({ where: { id: adminId } });
  revalidatePath("/admin/stjornendur");
}
