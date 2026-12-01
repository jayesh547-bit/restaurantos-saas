import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminOverview } from '../admin/AdminOverview';
import { ROUTES } from '../../constants/routes';

export const DashboardOverviewPage = () => {
  const navigate = useNavigate();

  return (
    <AdminOverview
      onNavigateToOrders={() => navigate(ROUTES.ORDERS)}
      onOpenAiCopilot={() => {
        // Dispatch custom event to open copilot modal
        window.dispatchEvent(new CustomEvent('open-ai-copilot'));
      }}
    />
  );
};
