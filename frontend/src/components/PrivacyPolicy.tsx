import React from 'react';
import Header from './Header';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header onToggleHistory={() => {}} isHistoryOpen={false} />
      <main className="flex-grow container mx-auto px-4 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>
          <p className="text-gray-600 mb-4">Last updated: June 11, 2026</p>
          
          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">1. Introduction</h2>
            <p className="text-gray-600 leading-relaxed">
              Welcome to Balóchi-Látini AI Translation. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you about how we look after your personal data when you visit our website and tell you about your privacy rights and how the law protects you.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">2. Data We Collect</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              We may collect, use, store and transfer different kinds of personal data about you which we have grouped together as follows:
            </p>
            <ul className="list-disc ml-6 text-gray-600 space-y-2">
              <li><strong>Identity Data:</strong> includes username or similar identifier.</li>
              <li><strong>Contact Data:</strong> includes email address.</li>
              <li><strong>Usage Data:</strong> includes information about how you use our website and services.</li>
              <li><strong>Translation Data:</strong> we may store text submitted for translation to improve our AI models, unless you opt out.</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">3. How We Use Your Data</h2>
            <p className="text-gray-600 leading-relaxed">
              We will only use your personal data when the law allows us to. Most commonly, we will use your personal data to provide the translation services, improve our AI models, and manage your account.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">4. Contact Us</h2>
            <p className="text-gray-600 leading-relaxed">
              If you have any questions about this privacy policy or our privacy practices, please contact us at <a href="mailto:shehzadkhalid04@gmail.com" className="text-blue-600 hover:underline">shehzadkhalid04@gmail.com</a>.
            </p>
          </section>
        </div>
      </main>
      <footer className="py-6 border-t border-gray-200 bg-white text-center text-sm text-gray-500">
        © 2026 Balóchi-Látini AI. All rights reserved.
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
