import { getCurrentAdmin } from "../services/authService";
import AdminLayout from "./AdminLayout";
import { colors } from "../theme";

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-white/40 text-xs uppercase tracking-wide">{label}</span>
      <span className="text-white text-sm">{value || "—"}</span>
    </div>
  );
}

export default function AdminSettings() {
  const admin = getCurrentAdmin();

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-white text-2xl font-bold mb-1">Settings</h1>
          <p className="text-white/40 text-sm">
            Account preferences for the signed-in admin.
          </p>
        </div>

        <section
          className="rounded-2xl p-6 flex flex-col gap-5"
          style={{
            backgroundColor: colors.surfacePanel,
            border: `1px solid ${colors.border}`,
          }}
        >
          <h2 className="text-white text-lg font-semibold">Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Display name"
              value={
                admin?.display_name || admin?.username || admin?.name || ""
              }
            />
            <Field label="Email" value={admin?.email || ""} />
            <Field
              label="Role"
              value={
                admin?.role_label ||
                admin?.role ||
                (admin?.is_super_admin ? "Super Admin" : "Admin")
              }
            />
          </div>
        </section>

        <section
          className="rounded-2xl p-6"
          style={{
            backgroundColor: colors.surfacePanel,
            border: `1px solid ${colors.border}`,
          }}
        >
          <h2 className="text-white text-lg font-semibold mb-2">Security</h2>
          <p className="text-white/50 text-sm">
            Password and security controls will appear here once available.
          </p>
        </section>

        <section
          className="rounded-2xl p-6"
          style={{
            backgroundColor: colors.surfacePanel,
            border: `1px solid ${colors.border}`,
          }}
        >
          <h2 className="text-white text-lg font-semibold mb-2">Preferences</h2>
          <p className="text-white/50 text-sm">
            Notification and display preferences coming soon.
          </p>
        </section>
      </div>
    </AdminLayout>
  );
}
