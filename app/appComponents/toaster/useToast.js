import { useContext } from "react";
import { ToastContext } from "./ToastProvider";

/**
 * @returns {Object} Premium Toast API
 *
 * @example
 * const toast = useToast();
 *
 * toast.success({ title: "Success", message: "Operation completed!" });
 * toast.error({ message: "Something went wrong" });
 */
export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast must be used within ToastProvider");
    }
    return context;
}