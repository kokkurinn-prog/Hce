import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { formatDateShort } from "@/lib/format";
import { InviteAdminForm } from "./invite-admin-form";
import { RemoveAdminButton } from "./remove-admin-button";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  const admins = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <div>
      <h1 className="font-display text-2xl text-ink">Stjórnendur</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Hér getur þú boðið öðrum aðgang að stjórnborðinu, t.d. tölvudeildinni, svo aðgangur að
        bókunarkerfinu sé ekki bundinn við einn einstakling. Sá sem er boðinn fær tölvupóst með
        hlekk til að velja sitt eigið lykilorð.
      </p>

      <div className="mt-8 rounded-2xl border border-line bg-white p-6">
        <InviteAdminForm />
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">Netfang</th>
              <th className="px-5 py-3 font-medium">Stofnaður</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {admins.map((admin) => (
              <tr key={admin.id}>
                <td className="px-5 py-4 font-medium text-ink">
                  {admin.email}
                  {admin.email === session?.email && <span className="ml-2 text-xs text-muted">(þú)</span>}
                </td>
                <td className="px-5 py-4 text-muted">{formatDateShort(admin.createdAt)}</td>
                <td className="px-5 py-4 text-right text-xs">
                  {admin.id !== session?.adminId && admins.length > 1 && (
                    <RemoveAdminButton adminId={admin.id} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
