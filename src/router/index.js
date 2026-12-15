import { createRouter, createWebHistory } from "vue-router";
import adminRoutes from "./admin.routes";
import publicRoutes from "./public.routes";
import studentRoutes from "./student.routes";
import NotFoundPage from "../pages/NotFoundPage.vue";

const routes = [
    ...publicRoutes,
    ...adminRoutes,
    ...studentRoutes,
    // 404 route - must be last
    {
        path: "/:pathMatch(.*)*",
        name: "notFound",
        component: NotFoundPage,
        meta: { title: "Page Not Found" }
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

function clearAuthStorage() {
    ["token", "role", "name", "user_id", "user", "expires_at", "token_type"].forEach((key) => {
        localStorage.removeItem(key);
    });
}

function hasValidToken() {
    const token = localStorage.getItem("token");
    if (!token || token === "undefined" || token === "null" || !token.trim()) {
        return false;
    }

    const expiresAt = localStorage.getItem("expires_at");
    if (expiresAt && expiresAt !== "undefined" && expiresAt !== "null") {
        const expiresTime = Date.parse(expiresAt);
        if (!Number.isNaN(expiresTime) && expiresTime <= Date.now()) {
            clearAuthStorage();
            return false;
        }
    }

    return true;
}

router.beforeEach((to, from, next) => {
    const isAuthenticated = hasValidToken();
    const role = localStorage.getItem("role");

    if (to.meta.publicPage) {
        return next();
    }

    if (to.meta.guest && isAuthenticated && !to.meta.publicPage) {
        if (role === "admin" || role === "guru") {
            return next({ path: "/admin" });
        }
        return next({ path: "/dashboard" });
    }

    const requiresAuth = to.matched.some(
        (record) => record.meta.requiresAuth || (!record.meta.guest && !record.meta.publicPage)
    );

    if (requiresAuth && !isAuthenticated) {
        return next({ path: "/login" });
    }

    if (isAuthenticated && to.path.startsWith("/admin") && role !== "admin" && role !== "guru") {
        return next({ path: role ? "/dashboard" : "/login" });
    }

    next();
});

export default router;
