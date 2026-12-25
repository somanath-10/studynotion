import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom';

const PrivateRoute = ({ children, role }) => {
    const { token } = useSelector((state) => state.auth);
    const { user, loading } = useSelector((state) => state.profile);
    const location = useLocation();
    if (!token) return <Navigate to="/login" replace state={{ returnTo: location.pathname + location.search }} />;
    if (role && loading && !user) return <div className="spinner mx-auto mt-12" role="status" aria-label="Loading your profile" />;
    if (role && user?.accountType !== role) return <Navigate to="/dashboard/my-profile" replace />;
    return children ?? <Outlet />;

}

export default PrivateRoute
