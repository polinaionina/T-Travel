import { lazy, Suspense } from 'react';
import type { ReactElement } from 'react';
import { Link, Route, Routes, useSearchParams } from 'react-router';

import { LoginPage, RegisterPage, useAuthStore } from '../../pages/auth';
import { MyTripsPage } from '../../pages/my-trips';
import {
    createTripView,
    homePath,
    loginPath,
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
    const userId = useAuthStore((state) => (mockEnabled ? state.userId : undefined));
    const [searchParams] = useSearchParams();
    return searchParams.get(tripViewParam) === createTripView ? (
        <Suspense fallback={<p role="status">Загружаем форму поездки…</p>}>
            <TripParametersPage key={userId} userId={userId} />
        </Suspense>
    ) : (
        <MyTripsPage key={userId} userId={userId} />
    );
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
