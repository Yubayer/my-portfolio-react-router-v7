import React, { useState } from "react";

import TextField from "./TextField";

export default function PasswordField(props) {

    const [showPassword, setShowPassword] =
        useState(false);

    return (
        <div className="form-password-field">

            <TextField
                {...props}
                type={
                    showPassword
                        ? "text"
                        : "password"
                }
            />

            <button
                type="button"
                onClick={() =>
                    setShowPassword((prev) => !prev)
                }
            >
                {showPassword ? "Hide" : "Show"}
            </button>
        </div>
    );
}