import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {loginUser, registerUser, getCurrentUser} from "../../services/authService";

// 1. LOGIN
export const login = createAsyncThunk(
    "auth/login",
    async (credentials, { rejectWithValue }) => {
        try {
            const data = await loginUser(credentials);

            localStorage.setItem("token", data.token);

            return data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Login failed"
            );
        }
    }
);

// 2. REGISTER
export const register = createAsyncThunk(
    "auth/register",
    async (userData, { rejectWithValue }) => {
        try {
            const data = await registerUser(userData);

            localStorage.setItem("token", data.token);

            return data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Registration failed"
            );
        }
    }
);

// 3. RESTORE SESSION
export const restoreSession = createAsyncThunk(
    "auth/restoreSession",
    async (_, { rejectWithValue }) => {
        const token = localStorage.getItem("token");

        // No saved token means no session to restore
        if (!token) {
            return null;
        }

        try {
            const data = await getCurrentUser();

            return {
                user: data.user,
                token
            };
        } catch (error) {
            // Remove the token only if the backend rejects it
            if (error.response?.status === 401) {
                localStorage.removeItem("token");
            }

            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to restore your session"
            );
        }
    }
);

const authSlice = createSlice({
    name: "auth",

    initialState: {
        user: null,
        token: localStorage.getItem("token"),
        isAuthenticated: false,
        isLoading: false,
        isInitializing: true,
        error: null
    },

    reducers: {
        logout: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
        },

        clearError: (state) => {
            state.error = null;
        }
    },

    extraReducers: (builder) => {
        builder
            // LOGIN
            .addCase(login.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(login.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
                state.isAuthenticated = true;
            })
            .addCase(login.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            // REGISTRATION
            .addCase(register.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(register.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
                state.isAuthenticated = true;
            })
            .addCase(register.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            // SESSION RESTORATION
            .addCase(restoreSession.pending, (state) => {
                state.isInitializing = true;
            })
            .addCase(restoreSession.fulfilled, (state, action) => {
                state.isInitializing = false;

                if (action.payload) {
                    state.user = action.payload.user;
                    state.token = action.payload.token;
                    state.isAuthenticated = true;
                } else {
                    state.user = null;
                    state.token = null;
                    state.isAuthenticated = false;
                }
            })
            .addCase(restoreSession.rejected, (state, action) => {
                state.isInitializing = false;
                state.user = null;
                state.isAuthenticated = false;
                state.token = localStorage.getItem("token");
                state.error = action.payload;
            });
    }
});

const logoutAction = authSlice.actions.logout;

// Remove the saved token when logging out
export const logout = () => (dispatch) => {
    localStorage.removeItem("token");
    dispatch(logoutAction());
};

export const { clearError } = authSlice.actions;

export default authSlice.reducer;
