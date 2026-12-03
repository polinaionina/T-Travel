import type { ReactElement } from 'react';
import { Link, Route, Routes, useSearchParams } from 'react-router';

import { MyTripsPage } from '../../pages/my-trips';
import { TripParametersPage } from '../../pages/trip-parameters';
import { createTripView, homePath, tripViewParam } from '../../shared/routes';
import { RootLayout } from '../layouts/RootLayout';

function TripsRoute(): ReactElement {
    const [searchParams] = useSearchParams();
    return searchParams.get(tripViewParam) === createTripView ? (
        <TripParametersPage />
    ) : (
        <MyTripsPage />
    );
}

export function AppRoutes(): ReactElement {
    return (
        <Routes>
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
