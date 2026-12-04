import { lazy, Suspense, useState } from 'react';
import type { ReactElement } from 'react';
import { Link, Route, Routes, useSearchParams } from 'react-router';

import { LoginPage, RegisterPage } from '../../pages/auth';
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

function TripsRoute({ userId }: { userId?: string }): ReactElement {
    const [searchParams] = useSearchParams();
    return searchParams.get(tripViewParam) === createTripView ? (
        <Suspense fallback={<p role="status">Загружаем форму поездки…</p>}>
            <TripParametersPage />
        </Suspense>
    ) : (
        <MyTripsPage key={userId} userId={userId} />
    );
}

export function AppRoutes(): ReactElement {
    const mockEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true';
    const [userId, setUserId] = useState(() =>
        mockEnabled ? (sessionStorage.getItem('t-travel:demo-user-id') ?? undefined) : undefined,
    );

    function signIn(id: string): void {
        sessionStorage.setItem('t-travel:demo-user-id', id);
        setUserId(id);
    }

    return (
        <Routes>
            <Route element={<AuthLayout />}>
                <Route
                    path={loginPath}
                    element={<LoginPage onMockSignIn={mockEnabled ? signIn : undefined} />}
                />
                <Route path={registerPath} element={<RegisterPage />} />
            </Route>
            <Route element={<RootLayout />}>
                <Route index element={<TripsRoute userId={userId} />} />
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
