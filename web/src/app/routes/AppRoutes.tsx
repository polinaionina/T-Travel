import { lazy, Suspense } from 'react';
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

function TripsRoute(): ReactElement {
    const [searchParams] = useSearchParams();
    return searchParams.get(tripViewParam) === createTripView ? (
        <Suspense fallback={<p role="status">Загружаем форму поездки…</p>}>
            <TripParametersPage />
        </Suspense>
    ) : (
        <MyTripsPage />
    );
}

export function AppRoutes(): ReactElement {
    return (
        <Routes>
            <Route element={<AuthLayout />}>
                <Route path={loginPath} element={<LoginPage />} />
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
