import { useCallback, useEffect, useRef, useState } from "react";
import AuthContext from "./AuthContext";
import api from "../services/api";

const AuthProvider = ({ children }) => {
    const [session, setSession] = useState({ status: "loading", user: null });
    const sessionRequest = useRef(null);

    const getCurrentUser = useCallback(async () => {
        sessionRequest.current?.abort();
        const request = new AbortController();
        sessionRequest.current = request;
        setSession({ status: "loading", user: null });
        try {
            const { data } = await api.get("/auth/me", { signal: request.signal, timeout: 10000 });
            if (!data?.user?._id) throw new Error("Invalid account response");
            if (!request.signal.aborted) setSession({ status: "ready", user: data.user });
        } catch (error) {
            if (request.signal.aborted) return;
            const response = error.response;
            const message = response?.data?.message;
            let status = "error";
            if (response?.status === 401 && message !== "Unable to load your account details. Please try again.") {
                status = /expired|invalid/i.test(message ?? "") ? "expired" : "guest";
            } else if (response?.status === 404 && response.data?.success === false) {
                status = "expired";
            }
            setSession({ status, user: null });
        } finally {
            if (sessionRequest.current === request) sessionRequest.current = null;
        }
    }, []);

    useEffect(() => {
        getCurrentUser();
        return () => sessionRequest.current?.abort();
    }, [getCurrentUser]);

    const setUser = useCallback((user) => {
        sessionRequest.current?.abort();
        setSession({ status: user ? "ready" : "guest", user });
    }, []);

    const expireSession = useCallback(() => {
        sessionRequest.current?.abort();
        setSession({ status: "expired", user: null });
    }, []);

    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user: session.user,
                setUser,
                loading: session.status === "loading",
                sessionStatus: session.status,
                expireSession,
                logout,
                getCurrentUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;
