// routes/dashboard/blogs/$id/edit.jsx
// This page simply redirects to the main edit page ($id/index.jsx)
// You can also use this as a dedicated edit-only view if needed.

import { redirect } from "react-router";

export async function loader({ params }) {
    // Redirect to the main blog detail/edit page
    return redirect(`/dashboard/blogs/${params.id}`);
}

export default function BlogEditRedirect() {
    return null;
}