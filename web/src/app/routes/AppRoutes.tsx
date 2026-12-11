import { lazy, Suspense } from 'react';
import type { ReactElement } from 'react';
import { Link, Navigate, Route, Routes, useSearchParams } from 'react-router';

import { LoginPage, RegisterPage, useAuthStore } from '../../pages/auth';
import { MyTripsPage } from '../../pages/my-trips';
import { ProfilePage } from '../../pages/profile';
import {
    createTripView,
    homePath,
    loginPath,
    profilePath,
    registerPath,
    tripViewParam,
} from '../../shared/routes';
import { AuthLayout } from '../layouts/AuthLayout';
import { RootLayout } from '../layouts/RootLayout';

const TripParametersPage = lazy(() =>
    import('../../pages/trip-parameters').then((module) => ({
        default: module.TripParametersPage,
    })),
);

const mockEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true';

function TripsRoute(): ReactElement {
    const userId = useAuthStore((state) => state.userId);
    const [searchParams] = useSearchParams();
    if (searchParams.get(tripViewParam) !== createTripView) {
        return <MyTripsPage userId={userId} />;
    }
    if (!userId) return <Navigate to={loginPath} replace />;

    return (
        <Suspense fallback={<p role="status">Загружаем форму поездки…</p>}>
            <TripParametersPage key={userId} userId={userId} />
        </Suspense>
    );
}

function ProfileRoute(): ReactElement {
    const userId = useAuthStore((state) => state.userId);
    const email = useAuthStore((state) => state.email);
    const fullName = useAuthStore((state) => state.fullName);
    if (!userId) return <Navigate to={loginPath} replace />;

    return <ProfilePage key={userId} userId={userId} email={email} fullName={fullName} />;
}

export function AppRoutes(): ReactElement {
    return (
        <Routes>
            <Route element={<AuthLayout />}>
                <Route path={loginPath} element={<LoginPage mockEnabled={mockEnabled} />} />
                <Route path={registerPath} element={<RegisterPage />} />
            </Route>
            <Route element={<RootLayout />}>
                <Route index element={<TripsRoute />} />
                <Route path={profilePath} element={<ProfileRoute />} />
                <Route
                    path={`${profilePath}/settings`}
                    element={<Navigate to={profilePath} replace />}
                />
                <Route
                    path="*"
                    element={
                        <>
                            <h1>Страница не найдена</h1>
                            <Link to={homePath}>Мои поездки</Link>
                        </>
                    }
                />
            </Route>
        </Routes>
    );
}
