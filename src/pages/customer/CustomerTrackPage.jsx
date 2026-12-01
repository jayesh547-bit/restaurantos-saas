import React from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { CustomerTracking } from './CustomerTracking';
import { ROUTES } from '../../constants/routes';
import { ToastContainer } from '../../components/common/ToastContainer';

export const CustomerTrackPage = () => {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('token');
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-lavender-50">
      <CustomerTracking
        orderId={orderId}
        trackingToken={tokenParam}
        onBackToMenu={() => navigate(ROUTES.getOrderUrl())}
      />
      <ToastContainer />
    </div>
  );
};
