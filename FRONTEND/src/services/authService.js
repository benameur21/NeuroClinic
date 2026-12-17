import api from "./api";

// Login an existing user
export const loginUser = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    return response.data;
};

// Register a new patient
export const registerUser = async (userData) => {
    const response = await api.post("/auth/register", userData);

    return response.data;
};

// Get the currently authenticated user
export const getCurrentUser = async () => {
    const response = await api.get("/auth/me");

    return response.data;
};