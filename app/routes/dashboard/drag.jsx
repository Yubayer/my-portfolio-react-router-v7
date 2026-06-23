// import React, { useState } from "react";
// import { useSortable } from "@/hooks/useSortable";
// import prisma from "@/db.server";
// import { useLoaderData, useFetcher } from "react-router";

// // ১. ডাটাবেজ থেকে ডাটা লোড — sortOrder অনুযায়ী sort hook ই করবে, তাই এখানে orderBy লাগে না
// export const loader = async () => {
//     const faqs = await prisma.faqItem.findMany();
//     return faqs;
// };

// // ২. শুধু একটা আইটেমের sortOrder আপডেট (Strategy B — fractional, fast)
// //    fetcher.submit এ intent="update-one" পাঠালে এই branch চলবে
// export const action = async ({ request }) => {
//     const formData = await request.formData();
//     const intent = formData.get("intent");

//     if (intent === "update-one") {
//         const id = formData.get("id");
//         const sortOrder = parseFloat(formData.get("sortOrder"));
//         await prisma.faqItem.update({
//             where: { id },
//             data: { sortOrder },
//         });
//         return { success: true };
//     }

//     if (intent === "bulk-renumber") {
//         const changed = JSON.parse(formData.get("changedItems"));
//         await prisma.$transaction(
//             changed.map((item) =>
//                 prisma.faqItem.update({
//                     where: { id: item.id },
//                     data: { sortOrder: item.sortOrder },
//                 })
//             )
//         );
//         return { success: true };
//     }

//     return { success: false };
// };

// function App() {
//     const initialFaqs = useLoaderData();
//     const fetcher = useFetcher();
//     const [error, setError] = useState(null);

//     const isSaving = fetcher.state !== "idle";

//     const { items: faqs, parentProps, itemProps, setItems } = useSortable(
//         "faq-container",
//         initialFaqs,
//         {
//             sortKey: "sortOrder",
//             disabled: isSaving,
//             sortStep: 1000,
//             onSortEnd: ({ movedItem, newSortValue, changedItems, originalList }) => {
//                 setError(null);

//                 // Strategy B: শুধু সরানো আইটেমের sortOrder আপডেট — একটা DB row touch হবে
//                 // (Strategy A চাইলে নিচের block টা বদলে changedItems পাঠাতে পারো)
//                 fetcher.submit(
//                     {
//                         intent: "update-one",
//                         id: movedItem.id,
//                         sortOrder: String(newSortValue),
//                     },
//                     { method: "post" }
//                 );

//                 // ব্যাকআপ — সেভ ফেল করলে রোলব্যাকের জন্য
//                 rollbackRef.current = originalList;
//             },
//         }
//     );

//     // সেভ ফেল করলে UI রোলব্যাক
//     const rollbackRef = React.useRef(null);
//     React.useEffect(() => {
//         if (fetcher.state === "idle" && fetcher.data) {
//             if (!fetcher.data.success && rollbackRef.current) {
//                 setItems(rollbackRef.current);
//                 setError("Failed to save order. Reverted.");
//             }
//             rollbackRef.current = null;
//         }
//     }, [fetcher.state, fetcher.data, setItems]);

//     return (
//         <div style={pageStyle}>
//             <div style={headerStyle}>
//                 <h2 style={titleStyle}>FAQ Order Manager</h2>
//                 <span style={statusStyle(isSaving)}>
//                     {isSaving ? "Saving..." : "Synced"}
//                 </span>
//             </div>

//             {error && <div style={errorStyle}>{error}</div>}

//             <div style={listWrapperStyle}>
//                 <div {...parentProps()} style={containerStyle}>
//                     {faqs.length === 0 ? (
//                         <p style={emptyStyle}>No FAQs yet.</p>
//                     ) : (
//                         <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
//                             {faqs.map((faq, index) => {
//                                 const props = itemProps(index, faq.id, {
//                                     style: itemBaseStyle,
//                                 });
//                                 return (
//                                     <div key={faq.id} {...props}>
//                                         <div style={rowStyle}>
//                                             <span style={handleStyle}>☰</span>
//                                             <div style={{ flex: 1 }}>
//                                                 <div style={questionStyle}>{faq.question}</div>
//                                                 <div style={metaStyle}>
//                                                     {faq.category} · order {faq.sortOrder}
//                                                 </div>
//                                             </div>
//                                         </div>
//                                     </div>
//                                 );
//                             })}
//                         </div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// }

// const pageStyle = {
//     padding: "40px",
//     fontFamily: "sans-serif",
//     backgroundColor: "#f8fafc",
//     minHeight: "100vh",
// };

// const headerStyle = {
//     display: "flex",
//     justifyContent: "space-between",
//     alignItems: "center",
//     maxWidth: "500px",
//     margin: "0 auto 24px",
// };

// const titleStyle = {
//     color: "#1e293b",
//     margin: 0,
// };

// const statusStyle = (isSaving) => ({
//     fontSize: "13px",
//     padding: "4px 10px",
//     borderRadius: "999px",
//     background: isSaving ? "#fef3c7" : "#d1fae5",
//     color: isSaving ? "#92400e" : "#065f46",
// });

// const errorStyle = {
//     maxWidth: "500px",
//     margin: "0 auto 16px",
//     padding: "10px 14px",
//     background: "#fee2e2",
//     color: "#991b1b",
//     borderRadius: "8px",
//     fontSize: "14px",
// };

// const listWrapperStyle = {
//     display: "flex",
//     justifyContent: "center",
// };

// const containerStyle = {
//     background: "#ffffff",
//     padding: "24px",
//     borderRadius: "16px",
//     width: "500px",
//     boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
// };

// const itemBaseStyle = {
//     padding: "16px",
//     borderRadius: "12px",
//     fontWeight: "600",
//     userSelect: "none",
//     background: "#ffffff",
//     color: "#1e293b",
// };

// const rowStyle = {
//     display: "flex",
//     alignItems: "center",
//     gap: "12px",
// };

// const handleStyle = {
//     color: "#94a3b8",
//     fontSize: "18px",
// };

// const questionStyle = {
//     fontSize: "15px",
//     fontWeight: "600",
//     color: "#1e293b",
// };

// const metaStyle = {
//     fontSize: "12px",
//     color: "#94a3b8",
//     fontWeight: "400",
//     marginTop: "2px",
// };

// const emptyStyle = {
//     textAlign: "center",
//     color: "#94a3b8",
// };

// export default App;


import React, { useMemo, useEffect } from "react";
import { useSortable } from "@/hooks/useSortable";
import prisma from "@/db.server";
import { useLoaderData, useFetcher } from "react-router";

// ১. ডাটাবেজ থেকে FAQs লোড — sort hook ই করবে
export const loader = async () => {
    const faqs = await prisma.faqItem.findMany();
    return faqs;
};

// ২. পুরো লিস্ট sequential renumber (Strategy A — manual save, একবারেই সব ঠিক)
export const action = async ({ request }) => {
    const formData = await request.formData();
    const sortedIds = JSON.parse(formData.get("sortedIds"));

    await prisma.$transaction(
        sortedIds.map((id, index) =>
            prisma.faqItem.update({
                where: { id },
                data: { sortOrder: (index + 1) * 1000 },
            })
        )
    );
    return { success: true };
};

function App() {
    const initialFaqs = useLoaderData();
    const fetcher = useFetcher();
    const isSaving = fetcher.state !== "idle";

    // sortKey দিলে hook সর্ট করে রাখবে; onSortEnd না দেওয়াতে কিছু DB তে সেভ হবে না
    const { items: faqs, parentProps, itemProps } = useSortable(
        "faq-container",
        initialFaqs,
        {
            sortKey: "sortOrder",
            disabled: isSaving,
        }
    );

    // initial অর্ডারটা মনে রাখা — "dirty" check করার জন্য
    const initialOrder = useMemo(
        () => [...initialFaqs]
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((f) => f.id)
            .join(","),
        [initialFaqs]
    );
    const currentOrder = faqs.map((f) => f.id).join(",");
    const isDirty = initialOrder !== currentOrder;

    // সেভ সফল হলে success indicator কিছুক্ষণ পরে clear হবে
    const [savedFlash, setSavedFlash] = React.useState(false);
    useEffect(() => {
        if (fetcher.state === "idle" && fetcher.data?.success) {
            setSavedFlash(true);
            const t = setTimeout(() => setSavedFlash(false), 2000);
            return () => clearTimeout(t);
        }
    }, [fetcher.state, fetcher.data]);

    const handleSave = () => {
        fetcher.submit(
            { sortedIds: JSON.stringify(faqs.map((f) => f.id)) },
            { method: "post" }
        );
    };

    return (
        <div style={pageStyle}>
            <div style={cardStyle}>
                <div style={headerStyle}>
                    <div>
                        <h2 style={titleStyle}>FAQ Order</h2>
                        <p style={subtitleStyle}>Drag to reorder, then save.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={!isDirty || isSaving}
                        style={buttonStyle(isDirty, isSaving)}
                    >
                        {isSaving ? "Saving..." : savedFlash ? "Saved ✓" : "Update Order"}
                    </button>
                </div>

                <div {...parentProps()}>
                    {faqs.length === 0 ? (
                        <p style={emptyStyle}>No FAQs yet.</p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {faqs.map((faq, index) => {
                                const props = itemProps(index, faq.id, { style: itemBaseStyle });
                                return (
                                    <div key={faq.id} {...props}>
                                        <span style={positionStyle}>{index + 1}</span>
                                        <span style={handleStyle}>☰</span>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={questionStyle}>{faq.question}</div>
                                            <div style={metaStyle}>
                                                {faq.category} · saved order {faq.sortOrder}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {isDirty && !isSaving && (
                    <p style={dirtyHintStyle}>You have unsaved changes.</p>
                )}
            </div>
        </div>
    );
}

const pageStyle = {
    padding: "40px 20px",
    fontFamily: "sans-serif",
    backgroundColor: "#f8fafc",
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
};

const cardStyle = {
    background: "#ffffff",
    padding: "28px",
    borderRadius: "16px",
    width: "100%",
    maxWidth: "560px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
};

const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "24px",
    gap: "16px",
};

const titleStyle = {
    color: "#1e293b",
    margin: "0 0 4px 0",
    fontSize: "20px",
};

const subtitleStyle = {
    color: "#94a3b8",
    margin: 0,
    fontSize: "13px",
};

const buttonStyle = (isDirty, isSaving) => ({
    padding: "10px 18px",
    borderRadius: "10px",
    border: "none",
    fontSize: "14px",
    fontWeight: 600,
    cursor: !isDirty || isSaving ? "not-allowed" : "pointer",
    background: !isDirty ? "#e2e8f0" : isSaving ? "#a5b4fc" : "#4f46e5",
    color: !isDirty ? "#94a3b8" : "#ffffff",
    transition: "all 0.15s ease",
    whiteSpace: "nowrap",
});

const itemBaseStyle = {
    padding: "14px 16px",
    borderRadius: "12px",
    background: "#ffffff",
    color: "#1e293b",
    userSelect: "none",
    display: "flex",
    alignItems: "center",
    gap: "12px",
};

const positionStyle = {
    background: "#eef2ff",
    color: "#4f46e5",
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "13px",
    fontWeight: 600,
    flexShrink: 0,
};

const handleStyle = {
    color: "#94a3b8",
    fontSize: "16px",
};

const questionStyle = {
    fontSize: "14px",
    fontWeight: 600,
    color: "#1e293b",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
};

const metaStyle = {
    fontSize: "12px",
    color: "#94a3b8",
    fontWeight: 400,
    marginTop: "2px",
};

const emptyStyle = {
    textAlign: "center",
    color: "#94a3b8",
    padding: "20px",
};

const dirtyHintStyle = {
    marginTop: "16px",
    marginBottom: 0,
    fontSize: "13px",
    color: "#d97706",
    textAlign: "center",
};

export default App;