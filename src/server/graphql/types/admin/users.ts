import { startAdminSession } from "@/server/auth/session";
import { changeAdminPassword, createAdminUser, deleteAdminUser } from "@/server/services/admin-users";
import { requireAdmin, type Builder } from "../../builder";

export function defineUserTypes(builder: Builder) {
  const AdminUserRef = builder.objectRef<{ id: string; email: string; name: string }>("AdminUser").implement({
    fields: (t) => ({ id: t.exposeID("id"), email: t.exposeString("email"), name: t.exposeString("name") }),
  });

  const AdminUserInput = builder.inputType("AdminUserInput", {
    fields: (t) => ({
      email: t.string({ required: true }),
      name: t.string({ required: true }),
      password: t.string({ required: true }),
    }),
  });

  builder.mutationFields((t) => ({
    createAdminUser: t.field({
      type: AdminUserRef,
      description: "Gives a colleague access to the back-office. Fails with DUPLICATE_EMAIL if the account exists.",
      args: { input: t.arg({ type: AdminUserInput, required: true }) },
      resolve: (_, { input }, context) => {
        requireAdmin(context);
        return createAdminUser(input);
      },
    }),
    deleteAdminUser: t.boolean({
      args: { id: t.arg.id({ required: true }) },
      resolve: async (_, { id }, context) => {
        const admin = requireAdmin(context);
        await deleteAdminUser(id, admin.userId);
        return true;
      },
    }),
    changeMyPassword: t.boolean({
      description: "Fails with WRONG_PASSWORD when the current password does not match.",
      args: {
        currentPassword: t.arg.string({ required: true }),
        newPassword: t.arg.string({ required: true }),
      },
      resolve: async (_, { currentPassword, newPassword }, context) => {
        const admin = requireAdmin(context);
        const user = await changeAdminPassword(admin.userId, currentPassword, newPassword);
        // Every other session of this account ends with the old password; keep this one signed in.
        await startAdminSession(user);
        return true;
      },
    }),
  }));
}
