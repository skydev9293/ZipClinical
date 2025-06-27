'use client';

import React from 'react';
import { CreditCard } from 'lucide-react';

interface SubscriptionProps {
  onBack?: () => void;
}

const Subscription: React.FC<SubscriptionProps> = ({ onBack }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription Management</h1>
        <p className="text-gray-600 mt-1">Manage your organization's subscription and billing</p>
      </div>

      {/* Subscription Content */}
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="text-center">
          <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Subscription Management</h3>
          <p className="text-gray-500">
            Subscription management features will be available soon.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Subscription;