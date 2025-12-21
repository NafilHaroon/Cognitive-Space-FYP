import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../Navigation/Navbar';
import Sidebar from '../Navigation/Sidebar';
import Footer from '../Navigation/Footer';
import FloatingChatbotButton from '../Chatbot/FloatingChatbotButton';

const Layout = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6 lg:p-8 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <Footer />
      
      {/* Floating Chatbot Button */}
      <FloatingChatbotButton />
    </div>
  );
};

export default Layout; 