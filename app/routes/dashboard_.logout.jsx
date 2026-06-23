// app/routes/dashboard.logout.jsx
import { redirect } from "react-router";
import { logout } from "../auth.server.js";

export const action = async function action({ request }) {
    throw await logout(request);
}

// কেউ GET এ /dashboard/logout এ গেলে login page এ পাঠাও
export const loader = async function loader() {
    throw redirect("/dashboard/login");
}