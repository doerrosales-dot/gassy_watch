import LoginForm from "@/components/LoginForm";

export default function StaffLoginPage() {
  return (
    <LoginForm
      portal="staff"
      title="Staff login"
      description="Workshop access for inventory, accounting, user admin, and the repair queue."
      defaultRedirect="/admin"
      alternateHref="/login/user"
      alternateLabel="Customer login →"
    />
  );
}
