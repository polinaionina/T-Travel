import { lazy, Suspense } from 'react';
import type { ReactElement } from 'react';
import {
    Link,
    Navigate,
    Route,
    Routes,
    useOutletContext,
    useParams,
    useSearchParams,
} from 'react-router';

import { LoginPage, RegisterPage } from '../../pages/auth';
import { MyTripsPage, TripDetailsPage } from '../../pages/my-trips';
import { ProfilePage } from '../../pages/profile';
import type { Profile } from '../../pages/profile';
import { useAuthStore } from '../../shared/auth/auth-store';
import {
    createTripView,
    homePath,
    loginPath,
    profilePath,
    registerPath,
    tripDetailsRoute,
    tripViewParam,
} from '../../shared/routes';
import { LoadingMessage } from '../../shared/ui/LoadingMessage';
import { AuthLayout } from '../layouts/AuthLayout';
import { RootLayout } from '../layouts/RootLayout';

const TripParametersPage = lazy(() =>
    import('../../pages/trip-parameters').then((module) => ({
        default: module.TripParametersPage,
    })),
);

function TripsRoute(): ReactElement {
    const userId = useAuthStore((state) => state.session?.account.userId);
    const [searchParams] = useSearchParams();
    if (searchParams.get(tripViewParam) !== createTripView) {
        return <MyTripsPage userId={userId} />;
    }
    if (!userId) return <Navigate to={loginPath} replace />;

    return (
        <Suspense fallback={<LoadingMessage>Загружаем форму поездки…</LoadingMessage>}>
            <TripParametersPage key={userId} userId={userId} />
        </Suspense>
    );
}

function ProfileRoute(): ReactElement {
    const account = useAuthStore((state) => state.session?.account);
    const profile = useOutletContext<Profile>();
    if (!account) return <Navigate to={loginPath} replace />;

    return <ProfilePage key={account.userId} profile={profile} />;
}

function TripDetailsRoute(): ReactElement {
    const userId = useAuthStore((state) => state.session?.account.userId);
    const orderId = Number(useParams().orderId);
    if (!userId) return <Navigate to={loginPath} replace />;
    if (!Number.isSafeInteger(orderId) || orderId <= 0) return <Navigate to={homePath} replace />;

    return <TripDetailsPage key={`${userId}:${orderId}`} orderId={orderId} />;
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
                <Route path={tripDetailsRoute} element={<TripDetailsRoute />} />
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
