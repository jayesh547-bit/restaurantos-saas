import React from 'react';
import { AdminAutomation } from '../admin/AdminAutomation';

export const DashboardAutomationPage = () => {
  return (
    <AdminAutomation
      onOpenAiCopilot={() => {
        window.dispatchEvent(new CustomEvent('open-ai-copilot'));
      }}
    />
  );
};
