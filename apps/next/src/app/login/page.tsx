import { LoginForm } from "@/components/login-form";
import { ResetOnNavigation } from "@/components/reset-on-navigation";

export default function LoginPage() {
  return (
    <div className="auth-page">
      <div className="container page">
        <div className="row">
          <div className="col-md-6 offset-md-3 col-xs-12">
            <h1 className="text-xs-center">Sign in</h1>
            <ResetOnNavigation>
              <LoginForm />
            </ResetOnNavigation>
          </div>
        </div>
      </div>
    </div>
  );
}
