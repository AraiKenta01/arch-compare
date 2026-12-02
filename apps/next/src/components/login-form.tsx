"use client";

import { useActionState } from "react";
import { login } from "@/actions/auth";
import { ErrorMessages } from "@/components/error-messages";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, { email: "", errors: [] });
  return (
    <>
      <ErrorMessages errors={state.errors} />
      <form action={formAction}>
        <fieldset className="form-group">
          <input
            className="form-control form-control-lg"
            type="text"
            name="email"
            placeholder="Email"
            defaultValue={state.email}
          />
        </fieldset>
        <fieldset className="form-group">
          <input className="form-control form-control-lg" type="password" name="password" placeholder="Password" />
        </fieldset>
        <button className="btn btn-lg btn-primary pull-xs-right" disabled={pending}>
          Sign in
        </button>
      </form>
    </>
  );
}
