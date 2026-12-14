import LoginForm from "@/components/LoginForm";

export default function UserLoginPage() {
  return (
    <LoginForm
      portal="user"
      title="Customer login"
      description="Submit a repair request and track its progress through the workshop."
      defaultRedirect="/portal"
      alternateHref="/login/staff"
      alternateLabel="Staff login →"
    />
  );
}
