import { SearchField } from "@/appComponents/formFields/formFields";
import { useState } from "react";

export default function SearchFieldDemoPage() {
    // Simple Search
    const [simpleQuery, setSimpleQuery] = useState("");
    const [selectedFruit, setSelectedFruit] = useState(null);

    // Rich Search
    const [query, setQuery] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const fruits = [
        "Apple",
        "Banana",
        "Cherry",
        "Orange",
        "Mango",
    ];

    const users = [
        {
            id: 1,
            name: "John Doe",
            email: "john@example.com",
            avatar: "https://i.pravatar.cc/100?img=1",
        },
        {
            id: 2,
            name: "Sarah Smith",
            email: "sarah@example.com",
            avatar: "https://i.pravatar.cc/100?img=2",
        },
        {
            id: 3,
            name: "Michael Johnson",
            email: "michael@example.com",
            avatar: "https://i.pravatar.cc/100?img=3",
        },
        {
            id: 4,
            name: "Emma Wilson",
            email: "emma@example.com",
            avatar: "https://i.pravatar.cc/100?img=4",
        },
    ];

    const [results, setResults] = useState(users);

    const fetchUsers = async (searchQuery) => {
        setIsLoading(true);

        await new Promise((resolve) => setTimeout(resolve, 500));

        const filtered = users.filter(
            (user) =>
                user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                user.email.toLowerCase().includes(searchQuery.toLowerCase()),
        );

        setResults(filtered);
        setIsLoading(false);
    };

    return (
        <div
            style={{
                padding: "50px",
                maxWidth: "700px",
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: "40px",
            }}
        >
            {/* Simple Example */}
            <div>
                <h2 style={{ marginBottom: "20px" }}>
                    Simple Search Example
                </h2>

                <SearchField
                    label="Search Fruits"
                    value={simpleQuery}
                    setValue={setSimpleQuery}
                    results={fruits}
                    onSelect={(item) => setSelectedFruit(item)}
                    placeholder="Search fruits..."
                />

                {selectedFruit && (
                    <div style={{ marginTop: "15px" }}>
                        Selected Fruit: <b>{selectedFruit}</b>
                    </div>
                )}
            </div>

            {/* Rich Example */}
            {/* <div>
                <h2 style={{ marginBottom: "20px" }}>
                    Rich Search Example
                </h2>

                <SearchField
                    label="Search Users"
                    value={query}
                    setValue={setQuery}
                    onSearch={(q) => fetchUsers(q)}
                    results={results}
                    loading={isLoading}
                    resultFormat="rich"
                    getResultKey={(u) => u.id}
                    getResultLabel={(u) => u.name}
                    renderResult={(u, _, active) => (
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                padding: "8px 0",
                                fontWeight: active ? 700 : 400,
                            }}
                        >
                            <img
                                src={u.avatar}
                                alt={u.name}
                                width={40}
                                height={40}
                                style={{
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                }}
                            />

                            <div>
                                <div>{u.name}</div>
                                <div
                                    style={{
                                        fontSize: "13px",
                                        opacity: 0.7,
                                    }}
                                >
                                    {u.email}
                                </div>
                            </div>
                        </div>
                    )}
                    onSelect={(u) => setSelectedUser(u)}
                    placeholder="Search by name or email..."
                    helperText="Type at least 2 characters"
                />

                {selectedUser && (
                    <div
                        style={{
                            marginTop: "20px",
                            padding: "16px",
                            border: "1px solid #ddd",
                            borderRadius: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                        }}
                    >
                        <img
                            src={selectedUser.avatar}
                            alt={selectedUser.name}
                            width={50}
                            height={50}
                            style={{
                                borderRadius: "50%",
                                objectFit: "cover",
                            }}
                        />

                        <div>
                            <div style={{ fontWeight: 700 }}>
                                {selectedUser.name}
                            </div>

                            <div>{selectedUser.email}</div>
                        </div>
                    </div>
                )}
            </div> */}
        </div>
    );
}