import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import SignIn from './pages/SignIn';
import Dashboard from './pages/Dashboard';
import Prompts from './pages/Prompts';
import Usage from './pages/Usage';
import UserHistory from './pages/UserHistory';
import Organizations from './pages/Organizations';
import Users from './pages/Users';
import CompanyManagement from './pages/CompanyManagement';
import TaskStatuses from './pages/TaskStatuses';
import TaskTypes from './pages/TaskTypes';
import TaskTags from './pages/TaskTags';
import StripeProducts from './pages/StripeProducts';
import StripePrices from './pages/StripePrices';
import StripePromoCodes from './pages/StripePromoCodes';
import Layout from './components/Layout';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('accessToken');
  return token ? <>{children}</> : <Navigate to="/signin" replace />;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('accessToken');
  return !token ? <>{children}</> : <Navigate to="/usage" replace />;
};

const App: React.FC = () => {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route 
            path="/signin" 
            element={
              <PublicRoute>
                <SignIn />
              </PublicRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/usage" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Usage />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/usage/user/:userId" 
            element={
              <ProtectedRoute>
                <Layout>
                  <UserHistory />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/prompts" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Prompts />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/organizations" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Organizations />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/users" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Users />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/company-management" 
            element={
              <ProtectedRoute>
                <Layout>
                  <CompanyManagement />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/task-statuses" 
            element={
              <ProtectedRoute>
                <Layout>
                  <TaskStatuses />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/task-types" 
            element={
              <ProtectedRoute>
                <Layout>
                  <TaskTypes />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/task-tags" 
            element={
              <ProtectedRoute>
                <Layout>
                  <TaskTags />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/stripe-products" 
            element={
              <ProtectedRoute>
                <Layout>
                  <StripeProducts />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/stripe-prices" 
            element={
              <ProtectedRoute>
                <Layout>
                  <StripePrices />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/stripe-promo-codes" 
            element={
              <ProtectedRoute>
                <Layout>
                  <StripePromoCodes />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/roles" 
            element={
              <ProtectedRoute>
                <Layout>
                  <div className="p-6">
                    <h1 className="text-2xl font-bold text-gray-900">Roles Management</h1>
                    <p className="text-gray-600 mt-2">Manage user roles and permissions</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/reports" 
            element={
              <ProtectedRoute>
                <Layout>
                  <div className="p-6">
                    <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
                    <p className="text-gray-600 mt-2">Manage system settings and configurations</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <ProtectedRoute>
                <Layout>
                  <div className="p-6">
                    <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
                    <p className="text-gray-600 mt-2">Manage system settings and configurations</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route path="/" element={<Navigate to="/usage" replace />} />
        </Routes>
        
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
          toastClassName="text-sm"
        />
      </div>
    </Router>
  );
};

export default App;