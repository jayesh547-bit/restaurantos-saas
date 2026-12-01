import React from 'react';
import { KitchenDisplay } from './KitchenDisplay';
import { ToastContainer } from '../../components/common/ToastContainer';

export const KitchenPage = () => {
  return (
    <>
      <KitchenDisplay />
      <ToastContainer />
    </>
  );
};
