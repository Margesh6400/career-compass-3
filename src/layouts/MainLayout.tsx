import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import AuthModal from '../components/AuthModal';

const MainLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f1c] flex flex-col">
      <AuthModal />
      <div className="fixed top-0 left-0 right-0 z-50 w-full pointer-events-none">
         <div className="pointer-events-auto">
           <Navbar />
         </div>
      </div>
      
      <main className="flex-1 w-full flex flex-col pt-28">
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;
