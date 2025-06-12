"use client"

import { motion } from 'framer-motion';
import {
  BeakerIcon,
  ClipboardDocumentCheckIcon,
  CloudArrowUpIcon,
  LockClosedIcon,
  ServerIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';

const features = [
  {
    name: 'Task-Specific AI Tools',
    description: 'Pre-configured AI tools designed specifically for healthcare workflows.',
    icon: BeakerIcon,
  },
  {
    name: 'No Prompt Engineering',
    description: 'Simply input your data and get professional, formatted results instantly.',
    icon: ClipboardDocumentCheckIcon,
  },
  {
    name: 'Secure & Compliant',
    description: 'Enterprise-grade security with HIPAA compliance built-in.',
    icon: LockClosedIcon,
  },
  {
    name: 'Team Collaboration',
    description: 'Share results and insights with your team seamlessly.',
    icon: UserGroupIcon,
  },
  {
    name: 'Cloud Integration',
    description: 'Easily integrate with your existing healthcare systems.',
    icon: CloudArrowUpIcon,
  },
  {
    name: 'Customizable Backend',
    description: 'Tailored prompts and outputs for your specific needs.',
    icon: ServerIcon,
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function Features() {
  return (
    <section id="features" className="py-32 px-4 relative">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-bold text-gray-900 mb-6"
          >
            Powerful Features for Healthcare Professionals
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed"
          >
            Everything you need to streamline your workflow with AI assistance,
            without the complexity of prompt engineering.
          </motion.p>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.name}
              variants={item}
              className="bg-white rounded-2xl p-8 hover:shadow-xl transition-all duration-300 border border-gray-100"
            >
              <div className="w-14 h-14 bg-indigo-100 rounded-xl flex items-center justify-center mb-6">
                <feature.icon className="w-8 h-8 text-indigo-600" />
              </div>
              <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                {feature.name}
              </h3>
              <p className="text-gray-600 text-lg leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
} 