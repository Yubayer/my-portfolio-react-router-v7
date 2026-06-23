import React from "react";

import TextField from "./TextField";

export default function NumberField(props) {

    return (
        <TextField
            {...props}
            type="number"
        />
    );
}